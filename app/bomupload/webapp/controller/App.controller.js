sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast"
], function (Controller, JSONModel, MessageToast) {
  "use strict";

  return Controller.extend("bomupload.controller.App", {
    onInit: function () {
      this.getView().setModel(new JSONModel({
        headers: [],
        items: []
      }));

      this.loadData();
    },

    onUpload: async function () {
      const fileUploader = this.byId("fileUploader");
      const file = fileUploader.oFileUpload.files[0];

      if (!file) {
        this.showMessage("Please choose a CSV file first.", "Warning");
        return;
      }

      try {
        this.showMessage("Uploading BOM file...", "Information");

        const base64 = await this.fileToBase64(file);

        const response = await fetch("/odata/v4/bom/uploadBOM", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            file: base64
          })
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error?.message || "Upload failed");
        }

        this.showMessage(result.value, "Success");
        MessageToast.show("BOM upload completed");

        fileUploader.clear();
        await this.loadData();
      } catch (error) {
        this.showMessage(error.message, "Error");
      }
    },

    fileToBase64: function (file) {
      return new Promise(function (resolve, reject) {
        const reader = new FileReader();

        reader.onload = function () {
          resolve(reader.result.split(",")[1]);
        };

        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    },

    loadData: async function () {
      try {
        const headersResponse = await fetch("/odata/v4/bom/BOMHeader");
        const itemsResponse = await fetch("/odata/v4/bom/BOMItem");

        const headersData = await headersResponse.json();
        const itemsData = await itemsResponse.json();

        this.getView().getModel().setData({
          headers: headersData.value || [],
          items: itemsData.value || []
        });
      } catch (error) {
        this.showMessage("Could not load BOM data.", "Error");
      }
    },

    showMessage: function (text, type) {
      const messageStrip = this.byId("messageStrip");

      messageStrip.setText(text);
      messageStrip.setType(type);
      messageStrip.setVisible(true);
    }
  });
});
