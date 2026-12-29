migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('theme')

    if (!col.fields.getByName('avg_rating')) {
      col.fields.add(
        new NumberField({
          name: 'avg_rating',
        }),
      )
    }

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('theme')
    const field = col.fields.getByName('avg_rating')
    if (field) {
      col.fields.remove(field)
    }
    app.save(col)
  },
)
