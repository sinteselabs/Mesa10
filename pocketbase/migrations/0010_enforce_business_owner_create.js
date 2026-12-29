migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('business')
    col.createRule = "@request.auth.id != '' && owner = @request.auth.id"
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('business')
    col.createRule = "@request.auth.id != ''"
    app.save(col)
  },
)
