namespace bom;

entity BOMHeader {
  key ID    : UUID;
  material  : String(50);
  plant     : String(10);
  createdAt : Timestamp;

  items     : Composition of many BOMItem on items.header = $self;
}

entity BOMItem {
  key ID    : UUID;
  header    : Association to BOMHeader;
  component : String(50);
  quantity  : Decimal(10,2);
  unit      : String(5);
}
