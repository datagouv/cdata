import { describe, expect, it } from 'vitest'
import { createApp } from 'vue'
import { configKey, type PluginConfig } from '~/datagouv-components/src/config'
import { useGetSchemaDocumentation } from '~/datagouv-components/src/functions/schemas'

function getSchemaDocumentation(config: Partial<PluginConfig>, name: string): string {
  const app = createApp({})
  app.provide(configKey, { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test', ...config })
  return app.runWithContext(() => useGetSchemaDocumentation())(name)
}

describe('the documentation of a schema', () => {
  it('is on the schemas site', () => {
    expect(getSchemaDocumentation({ schemasSiteUrl: 'https://schema.data.gouv.fr/' }, 'etalab/schema-irve-statique'))
      .toBe('https://schema.data.gouv.fr/etalab/schema-irve-statique/')
  })
})
