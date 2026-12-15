import { isSafeHttpUrl, type BadgeTone } from '@datagouv/components-next'
import { RiAlertLine, RiCheckboxCircleLine, RiFlaskLine } from '@remixicon/vue'
import type { Component } from 'vue'

const formats = ['mcp', 'skill', 'cli', 'rag'] as const
export type Format = typeof formats[number]

export const formatLabels: Record<Format, string> = {
  mcp: 'Serveur MCP',
  skill: 'Skill',
  cli: 'CLI',
  rag: 'RAG',
}

export const formatDescriptions: Record<Format, string> = {
  mcp: 'Un assistant IA interroge la source directement, pendant la conversation (Model Context Protocol).',
  skill: 'Des consignes et des références pour qu’un assistant de code utilise bien la source.',
  cli: 'Un outil en ligne de commande, pour un agent comme pour un développeur.',
  rag: 'Les textes de la source sont indexés pour qu’un assistant IA y cherche ses réponses (génération augmentée par la recherche).',
}

// The status of an integration says who stands behind the tool, and how far it can be relied on. On the cards it is
// the colour and the icon of the format's badge: the icon carries it for those who do not tell the colours apart
// (RGAA 3.1). « Officiel » looks like the « Certifié » badge of the organizations (primary, RiCheckboxCircleLine).
// The help of the status filter explains them.
// Any other status written in the Grist table shows as a neutral badge, without an icon.
export const statuses: Array<{ status: string, tone: BadgeTone, icon: Component, description: string }> = [
  { status: 'Officiel', tone: 'primary', icon: RiCheckboxCircleLine, description: 'Maintenu par le producteur de la donnée.' },
  { status: 'Expérimentation', tone: 'yellow', icon: RiFlaskLine, description: 'Fonctionne, mais peut changer ou s’arrêter.' },
  { status: 'Non officiel', tone: 'warning', icon: RiAlertLine, description: 'Proposé par un tiers, sans engagement du producteur.' },
]

export function statusDisplay(status?: string) {
  return statuses.find(item => item.status === status)
}

type Source = {
  titre: string
  description: string
  data_source_url: string
} & Partial<Record<`is_${Format}`, boolean> & Record<`${Format}_${'status' | 'url'}`, string>>

export interface GristCatalog {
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
