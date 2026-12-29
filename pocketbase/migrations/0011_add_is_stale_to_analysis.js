migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('analysis')

    if (!col.fields.getByName('is_stale')) {
      col.fields.add(
        new BoolField({
          name: 'is_stale',
        }),
      )
    }

    col.addIndex('idx_analysis_is_stale', false, 'is_stale', '')

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('analysis')

    const field = col.fields.getByName('is_stale')
    if (field) {
      col.fields.remove(field)
    }

    col.removeIndex('idx_analysis_is_stale')

    app.save(col)
  },
)
