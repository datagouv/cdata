import { buildAiCatalog, type GristCatalog } from '../../utils/ai-catalog'

export default cachedEventHandler(async () => {
  const catalog = await $fetch<GristCatalog>('https://grist.numerique.gouv.fr/api/docs/v8ozgi683MdT/tables/Description/records', {
    timeout: 5000,
    retry: 0,
  })

  return buildAiCatalog(catalog)
}, { maxAge: 300 })
