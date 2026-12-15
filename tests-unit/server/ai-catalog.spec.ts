import { describe, expect, it } from 'vitest'
import { buildAiCatalog } from '~/server/utils/ai-catalog'

const source = {
  titre: 'data.gouv.fr',
  data_source_url: 'https://www.data.gouv.fr/',
  description: 'Données publiques françaises',
  is_mcp: true,
  mcp_url: 'https://example.org/mcp',
  mcp_status: 'Expérimentation',
}

describe('AI catalog', () => {
  it('keeps the link and status of each format on a single source', () => {
    const fields = { ...source, is_rag: true, rag_url: 'https://example.org/rag', rag_status: 'Officiel' }
    expect(buildAiCatalog({ records: [{ id: 1, fields }] })).toEqual([{
      id: 1,
      title: source.titre,
      url: source.data_source_url,
      description: source.description,
      integrations: [
        { format: 'mcp', url: source.mcp_url, status: source.mcp_status },
        { format: 'rag', url: fields.rag_url, status: fields.rag_status },
      ],
    }])
  })

  it('skips drafts and formats without an enabled, usable link', () => {
    const catalog = buildAiCatalog({ records: [
      { id: 1, fields: { ...source, titre: ' ' } },
      { id: 2, fields: { ...source, is_mcp: false } },
      { id: 3, fields: { ...source, is_cli: true, cli_url: ' ', is_skill: true, skill_url: 'invalid' } },
    ] })
    expect(catalog.map(item => item.id)).toEqual([3])
    expect(catalog[0].integrations.map(item => item.format)).toEqual(['mcp'])
  })
})
