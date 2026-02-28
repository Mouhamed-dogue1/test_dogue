/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_2745097102")

  // add new field
  collection.fields.add(new Field({
    "hidden": false,
    "id": "relation3891234567",
    "name": "employee",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "relation",
    "cascadeDelete": false,
    "collectionId": "_pb_users_auth_",
    "minSelect": null,
    "maxSelect": 1
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_2745097102")

  // remove field
  collection.fields.removeById("relation3891234567")

  return app.save(collection)
})
