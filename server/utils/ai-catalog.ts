const formats = ['mcp', 'skill', 'cli', 'rag'] as const
type Format = typeof formats[number]

type Source = {
  titre: string
  description: string
  data_source_url: string
} & Partial<Record<`is_${Format}`, boolean> & Record<`${Format}_${'status' | 'url'}`, string>>

export interface GristCatalog {
  records: Array<{ id: number, fields: Source }>
}

function webUrl(value?: string) {
  const url = value && URL.parse(value)
  return url && ['http:', 'https:'].includes(url.protocol) ? url.href : undefined
}

export function buildAiCatalog({ records }: GristCatalog) {
  return records.flatMap(({ id, fields }) => {
    const title = fields.titre?.trim()
    const integrations = formats.flatMap((format) => {
      const url = webUrl(fields[`${format}_url`])
      if (!fields[`is_${format}`] || !url) return []
      return [{ format, url, status: fields[`${format}_status`] }]
    })

    if (!title || !integrations.length) return []
    return [{ id, title, description: fields.description, url: webUrl(fields.data_source_url), integrations }]
  })
}
