/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_3601097688")

  // update collection data
  unmarshal({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id = owner.id || @request.auth.role = 'admin'",
    "listRule": "@request.auth.role = 'admin' || @request.auth.id = employee.id",
    "updateRule": "@request.auth.id = owner.id || @request.auth.role = 'admin'",
    "viewRule": "@request.auth.role = 'admin' || @request.auth.id = employee.id"
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_3601097688")

  // update collection data
  unmarshal({
    "createRule": "",
    "deleteRule": "",
    "listRule": "",
    "updateRule": "",
    "viewRule": ""
  }, collection)

  return app.save(collection)
})
