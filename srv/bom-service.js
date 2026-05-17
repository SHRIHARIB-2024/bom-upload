const cds = require('@sap/cds');
const csv = require('csv-parser');
const { Readable } = require('stream');

module.exports = cds.service.impl(async function () {
  const { BOMHeader, BOMItem } = this.entities;

  this.on('uploadBOM', async (req) => {
    const file = req.data.file;

    if (!file) {
      req.error(400, 'No file uploaded');
    }

    const buffer = Buffer.isBuffer(file)
      ? file
      : Buffer.from(file, 'base64');

    const rows = [];

    await new Promise((resolve, reject) => {
      Readable.from(buffer)
        .pipe(csv())
        .on('data', row => rows.push(row))
        .on('end', resolve)
        .on('error', reject);
    });

    const tx = cds.transaction(req);
    const headerMap = new Map();

    let insertedHeaders = 0;
    let insertedItems = 0;
    let skippedItems = 0;

    for (const row of rows) {
      const material = row.material?.trim();
      const plant = row.plant?.trim();
      const component = row.component?.trim();
      const quantity = Number(row.quantity);
      const unit = row.unit?.trim();

      if (!material || !plant || !component || !unit || Number.isNaN(quantity)) {
        req.error(400, `Invalid CSV row: ${JSON.stringify(row)}`);
      }

      const headerKey = `${material}_${plant}`;
      let headerID = headerMap.get(headerKey);

      if (!headerID) {
        const existingHeader = await tx.run(
          SELECT.one.from(BOMHeader).where({ material, plant })
        );

        if (existingHeader) {
          headerID = existingHeader.ID;
        } else {
          headerID = cds.utils.uuid();

          await tx.run(
            INSERT.into(BOMHeader).entries({
              ID: headerID,
              material,
              plant,
              createdAt: new Date()
            })
          );

          insertedHeaders++;
        }

        headerMap.set(headerKey, headerID);
      }

      const existingItem = await tx.run(
        SELECT.one.from(BOMItem).where({
          header_ID: headerID,
          component
        })
      );

      if (existingItem) {
        skippedItems++;
        continue;
      }

      await tx.run(
        INSERT.into(BOMItem).entries({
          ID: cds.utils.uuid(),
          header_ID: headerID,
          component,
          quantity,
          unit
        })
      );

      insertedItems++;
    }

    return `BOM upload completed. Headers inserted: ${insertedHeaders}, Items inserted: ${insertedItems}, Items skipped: ${skippedItems}`;
  });
});
