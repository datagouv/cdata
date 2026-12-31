import type { Organization } from '@datagouv/components-next'

export function cleanSiret(siret: string | null | undefined): string | null {
  if (!siret) return null
  return siret.replace(/\s+/g, '')
}

// The organization presentation is publicly visible once its publication date is
// set. Mirrors the back `public_presentation_blocs` logic, letting the layout and
// the org root decide tab visibility and redirects from the lightweight
// `presentation_blocs_published_at` field (present in the default mask) without
// fetching the heavy `presentation_blocs` array — that one stays lazy-loaded on the
// presentation page only.
// An organization that publishes no data stays out of search engines, its pages included:
// anyone can create an organization and write free content in it.
export function isOrganizationIndexable(organization: Organization): boolean {
  return !!(organization.metrics.datasets || organization.metrics.dataservices || organization.metrics.reuses)
}

export function isOrganizationPresentationPublished(publishedAt: string | null | undefined): boolean {
  return !!publishedAt
}
