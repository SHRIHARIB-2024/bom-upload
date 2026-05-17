// srv/bom-service.cds
using bom from '../db/schema';

service BOMService {
  entity BOMHeader as projection on bom.BOMHeader;
  entity BOMItem   as projection on bom.BOMItem;

  action uploadBOM(file : LargeBinary) returns String;
}
