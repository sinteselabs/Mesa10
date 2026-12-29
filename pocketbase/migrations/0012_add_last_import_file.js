migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('business')

    if (!col.fields.getByName('last_import_file')) {
      col.fields.add(
        new FileField({
          name: 'last_import_file',
          maxSelect: 1,
          maxSize: 10485760,
          mimeTypes: ['text/csv', 'application/vnd.ms-excel', 'text/plain'],
        }),
      )
    }

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('business')
    const field = col.fields.getByName('last_import_file')
    if (field) {
      col.fields.remove(field)
    }
    app.save(col)
  },
)
