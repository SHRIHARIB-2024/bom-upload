// srv/cat-service.cds
service CatalogService {
  entity Books {
    key ID : Integer;
    title  : String;
    author : String;
  }
}
