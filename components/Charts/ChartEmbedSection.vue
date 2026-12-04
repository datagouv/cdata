<template>
  <MetadataSection
    :title="$t('Intégrer sur votre site')"
    title-tag="h2"
    class="py-0"
  >
    <p class="m-0 text-sm text-gray-plain">
      {{ $t('Le graphique intégré se met à jour avec les données et affiche toujours sa source.') }}
    </p>
    <CodeBlock
      :code="embedHtml"
      language="HTML"
      :label="$t('Copier le code d’intégration')"
      :copied-label="$t('Code d’intégration copié !')"
    />
  </MetadataSection>
</template>

<script setup lang="ts">
import { CodeBlock, MetadataSection, type Chart } from '@datagouv/components-next'

const props = defineProps<{
  chart: Chart
}>()

const siteConfig = useSiteConfig()

// The embed route (/embeds/charts/…) is still to build: it would show the chart frame alone.
const embedHtml = computed(() => {
  const src = `${siteConfig.url}/embeds/charts/${props.chart.id}`
  const title = props.chart.title.replaceAll('"', '&quot;')
  return [
    '<iframe',
    `  src="${src}"`,
    `  title="${title}"`,
    '  width="100%" height="480" style="border: 0" loading="lazy"',
    '></iframe>',
  ].join('\n')
})
</script>
