<template>
  <MetadataSidebar>
    <DescriptionList single-column>
      <div v-if="topic">
        <DescriptionListTerm>{{ $t('Thématique') }}</DescriptionListTerm>
        <DescriptionListDetails>
          {{ topic }}
        </DescriptionListDetails>
      </div>
      <div v-if="type">
        <DescriptionListTerm>{{ $t('Type') }}</DescriptionListTerm>
        <DescriptionListDetails>
          {{ type }}
        </DescriptionListDetails>
      </div>
      <div v-if="reuse.tags?.length">
        <DescriptionListTerm>{{ $t('Mots-clés') }}</DescriptionListTerm>
        <DescriptionListDetails class="flex flex-wrap gap-2">
          <Tag
            v-for="tag in reuse.tags"
            :key="tag"
            :to="{ path: '/reuses/search', query: { tag } }"
          >
            {{ tag }}
          </Tag>
        </DescriptionListDetails>
      </div>
      <div>
        <DescriptionListTerm>{{ $t('Dernière mise à jour') }}</DescriptionListTerm>
        <DescriptionListDetails>
          <FormattedDate :date="reuse.last_modified" />
        </DescriptionListDetails>
      </div>
      <div>
        <DescriptionListTerm>{{ $t('Date de création') }}</DescriptionListTerm>
        <DescriptionListDetails>
          <FormattedDate :date="reuse.created_at" />
        </DescriptionListDetails>
      </div>
    </DescriptionList>
    <div v-if="!metricsError">
      <!-- ClientOnly: the loading skeletons of StatBox get their ids from
           `Math.random()`, which differ between the server and the client render. -->
      <ClientOnly>
        <!-- `?? null`: StatBox shows its loading skeletons on a strict `null`, and
             `data` is `undefined` until the request answers. -->
        <StatBox
          :title="$t('Vues')"
          :data="reuseMetrics?.visits ?? null"
          size="sm"
          type="line"
          :summary="reuseMetrics?.visitsTotal ?? null"
          :since="metricsSince"
        />
      </ClientOnly>
    </div>
  </MetadataSidebar>
</template>

<script setup lang="ts">
import { DescriptionList, DescriptionListDetails, DescriptionListTerm, FormattedDate, getTopic, getType, MetadataSidebar, StatBox, Tag, useMetrics, type Reuse, type ReuseTopic, type ReuseType } from '@datagouv/components-next'

// Side metadata of a reuse page. Also shown on /design/metadata: the design page and
// the reuse pages render this same component, so they cannot drift apart.
const props = defineProps<{
  reuse: Reuse
}>()

const config = useRuntimeConfig()

// Loaded with `useAPI` rather than `useReuseType`, whose label only arrives on the client: the
// server render would miss the type. Both lists in parallel, to wait for one round trip only.
const [{ data: types }, { data: topics }] = await Promise.all([
  useAPI<Array<ReuseType>>('/api/1/reuses/types/'),
  useAPI<Array<ReuseTopic>>('/api/1/reuses/topics/'),
])
// Empty when a list fails to load: the row is then hidden, like any empty side metadata.
const type = computed(() => getType(types.value ?? [], props.reuse.type))
const topic = computed(() => getTopic(topics.value ?? [], props.reuse.topic))

const metricsSince = computed(() => {
  // max of the start of metrics computing and the creation of the reuse on the platform
  return [props.reuse.created_at, config.public.metricsSince].reduce((max, c) => c > max ? c : max)
})

const { getReuseMetrics } = useMetrics()

// `server: false` keeps the call out of the render: the metrics API is a third-party service
// and its numbers are secondary to the page, so waiting for it would delay the whole page.
// The box disappears on `error` rather than loading forever.
const { data: reuseMetrics, error: metricsError } = useAsyncData(
  () => `reuse-metrics-${props.reuse.id}`,
  () => props.reuse.id ? getReuseMetrics(props.reuse.id) : Promise.resolve(null),
  { lazy: true, server: false },
)
</script>
