routerAdd(
  'POST',
  '/backend/v1/facts/save',
  (e) => {
    const body = e.requestInfo().body || {}
    const businessId = body.business_id
    const factId = body.id || ''
    const category = body.category || 'outros'
    const text = body.text || ''
    const active = body.active !== undefined ? !!body.active : true

    if (!businessId) {
      return e.badRequestError('business_id e obrigatorio')
    }
    if (!text || !text.trim()) {
      return e.badRequestError('text e obrigatorio')
    }

    const allowedCategories = [
      'horarios',
      'politicas',
      'destaques',
      'melhorias',
      'contato',
      'outros',
    ]
    if (allowedCategories.indexOf(category) === -1) {
      return e.badRequestError(
        'categoria invalida. Valores permitidos: ' + allowedCategories.join(', '),
      )
    }

    let business
    try {
      business = $app.findRecordById('business', businessId)
    } catch (_) {
      return e.notFoundError('negocio nao encontrado')
    }

    const factCol = $app.findCollectionByNameOrId('business_fact')
    let isUpdate = false
    let textChanged = true
    let record

    if (factId) {
      try {
        record = $app.findRecordById('business_fact', factId)
        const existingBusinessId = record.get('business_id')
        if (existingBusinessId !== businessId) {
          return e.badRequestError('o fato nao pertence ao negocio informado')
        }
        const previousText = record.getString('text')
        textChanged = previousText !== text
        isUpdate = true
      } catch (_) {
        return e.notFoundError('fato nao encontrado')
      }
    } else {
      record = new Record(factCol)
      record.set('business_id', businessId)
    }

    record.set('category', category)
    record.set('text', text)
    record.set('active', active)

    try {
      $app.save(record)
    } catch (err) {
      $app.logger().error('failed to save business_fact', 'error', err.message || '')
      return e.json(500, { error: 'Falha ao salvar o fato. Tente novamente.' })
    }

    let embeddingWarning = false

    if (!isUpdate || textChanged) {
      try {
        const embedRes = $ai.embed({ input: text.trim() })
        const vec = embedRes.data[0].embedding
        if (Array.isArray(vec) && vec.length === 1536) {
          const saved = $app.findRecordById('business_fact', record.id)
          saved.set('fact_embedding', vec)
          $app.save(saved)
        } else {
          embeddingWarning = true
          $app.logger().warn('embedding returned invalid vector', 'fact_id', record.id)
        }
      } catch (err) {
        embeddingWarning = true
        $app
          .logger()
          .error(
            'embedding failed for business_fact',
            'fact_id',
            record.id,
            'error',
            err.message || '',
          )
      }
    }

    return e.json(200, {
      id: record.id,
      business_id: businessId,
      category: category,
      text: text,
      active: active,
      embedding_pending: embeddingWarning,
      message: embeddingWarning
        ? 'Fato salvo, mas o processamento do embedding falhou. O texto foi preservado.'
        : 'Fato salvo com sucesso.',
    })
  },
  $apis.requireAuth(),
)
