import { isSafeHttpUrl } from '@datagouv/components-next'

const formats = ['mcp', 'skill', 'cli', 'rag'] as const
type Format = typeof formats[number]

type Source = {
  titre: string
  description: string
  data_source_url: string
} & Partial<Record<`is_${Format}`, boolean> & Record<`${Format}_${'status' | 'url'}`, string>>

interface GristCatalog {
  records: Array<{ id: number, fields: Source }>
}

export function buildAiCatalog({ records }: GristCatalog) {
  return records.flatMap(({ id, fields }) => {
    const title = fields.titre?.trim()
    const integrations = formats.flatMap((format) => {
      const url = fields[`${format}_url`]
      if (!fields[`is_${format}`] || !isSafeHttpUrl(url)) return []
      return [{ format, url, status: fields[`${format}_status`] }]
    })

    if (!title || !integrations.length) return []
    const url = isSafeHttpUrl(fields.data_source_url) ? fields.data_source_url : undefined
    return [{ id, title, description: fields.description, url, integrations }]
  })
}
