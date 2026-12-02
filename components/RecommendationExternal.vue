<template>
  <div
    v-if="recommendation"
    data-track-content
    data-content-name="external recommendations"
    :data-content-piece="recommendation.id"
    :data-content-target="recommendation.id"
    class="container mb-8"
  >
    <!-- An invitation to go somewhere else: a primary banner with one action -->
    <BannerAction
      type="primary"
      :title="recommendation.title"
    >
      {{ recommendation.message }}
      <template #button>
        <BrandedButton
          :href="recommendation.url"
          new-tab
        >
          {{ recommendation.button }}
        </BrandedButton>
      </template>
    </BannerAction>
  </div>
</template>

<script setup lang="ts">
import { BannerAction, BrandedButton, useTranslation, type DatasetV2WithFullObject } from '@datagouv/components-next'
import type { ExternalRecommendation } from '~/types/recommendations'

const props = defineProps<{ dataset: DatasetV2WithFullObject }>()

const { locale } = useTranslation()
const shortLocale = computed(() => locale.split('-')[0])

const recommendation = computed(() => {
  const recommendations = props.dataset.extras['recommendations-externals'] as Array<ExternalRecommendation> || null
  if (!recommendations || !recommendations.length) return

  const recommendation = recommendations[0]

  const locale = shortLocale.value in recommendation.messages ? shortLocale.value : 'fr'
  return {
    id: recommendation.id,
    title: recommendation.messages[locale].title,
    message: recommendation.messages[locale].message,
    button: recommendation.messages[locale].button,
    url: recommendation.id,
  }
})
</script>
