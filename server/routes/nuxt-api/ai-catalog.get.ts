import type { GristCatalog } from '~/utils/ai-catalog'

/**
 * Records of the AI catalog (/outils-ia), read from its Grist table. The table changes a few times a
 * month and is the same for every visitor, so it is cached here: one call to Grist every five
 * minutes instead of one per rendered page, and a slow Grist only holds up the first request
 * after the cache expires. An error is not cached: the next request tries Grist again.
 */
export default cachedEventHandler(async (event) => {
  const { aiCatalogGristBaseUrl, aiCatalogGristTable } = useRuntimeConfig(event).public
  if (!aiCatalogGristBaseUrl || !aiCatalogGristTable) {
    throw createError({ statusCode: 503, statusMessage: 'AI catalog not configured' })
  }

  return await $fetch<GristCatalog>(
    `${aiCatalogGristBaseUrl}/tables/${aiCatalogGristTable}/records`,
    { timeout: 5000, retry: 0 },
  )
}, { maxAge: 300, swr: false })
