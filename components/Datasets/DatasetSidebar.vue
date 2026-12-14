<template>
  <MetadataSidebar>
    <DescriptionList single-column>
      <div>
        <DescriptionListTerm>
          <template v-if="hasContactPointsWithSpecificRole">
            {{ $t("Diffuseur") }}
          </template>
          <template v-else>
            {{ $t("Producteur") }}
          </template>
        </DescriptionListTerm>
        <DescriptionListDetails>
          <OrganizationIdentity
            v-if="dataset.organization"
            :organization="dataset.organization"
            as="h2"
          />
          <UserIdentity
            v-if="dataset.owner"
            :user="dataset.owner"
          />
          <SimpleBanner
            v-if="dataset.owner"
            type="warning"
            class="mt-3"
          >
            <template v-if="isDeletedUser(dataset.owner)">
              {{ $t("Ce jeu de données a été publié à l'initiative et sous la responsabilité d'un compte aujourd'hui supprimé.") }}
            </template>
            <template v-else>
              {{
                $t(
                  "Ce jeu de données a été publié à l'initiative et sous la responsabilité de {author}.",
                  {
                    author: `${dataset.owner.first_name} ${dataset.owner.last_name}`,
                  },
                )
              }}
            </template>
          </SimpleBanner>
        </DescriptionListDetails>
      </div>

      <div v-if="dataset.contact_points.length">
        <DescriptionListTerm>
          <template v-if="hasContactPointsWithSpecificRole">
            {{ $t("Attributions") }}
          </template>
          <template v-else>
            {{ $t("Contacts") }}
          </template>
        </DescriptionListTerm>
        <DescriptionListDetails class="space-y-1">
          <ContactPoint
            v-for="contact in dataset.contact_points"
            :key="contact.id"
            :contact
          />
        </DescriptionListDetails>
      </div>

      <div
        v-if="dataset.license && dataset.access_type === 'open'"
      >
        <DescriptionListTerm>
          {{ $t("Licence") }}
        </DescriptionListTerm>
        <DescriptionListDetails>
          <!-- A license is read, not reused elsewhere: a link to its text, no copy. -->
          <CdataLink
            v-if="dataset.license.url"
            :href="dataset.license.url"
            class="metadata-link"
          >
            {{ dataset.license.title }}
          </CdataLink>
          <template v-else>
            {{ dataset.license.title }}
          </template>
        </DescriptionListDetails>
      </div>

      <div>
        <DescriptionListTerm>
          {{ $t("Dernière mise à jour") }}
        </DescriptionListTerm>
        <DescriptionListDetails>
          <FormattedDate :date="dataset.last_update" />
        </DescriptionListDetails>
      </div>

      <AccessTypePanel
        v-if="dataset.access_type !== 'open'"
        :object="dataset"
      />
    </DescriptionList>

    <div
      v-if="!metricsError"
      class="grid gap-4 xl:grid-cols-2"
    >
      <!-- ClientOnly: the loading skeletons of StatBox get their ids from
           `Math.random()`, which differ between the server and the client render. -->
      <ClientOnly>
        <!-- `?? null`: StatBox shows its loading skeletons on a strict `null`, and
             `data` is `undefined` until the request answers. -->
        <StatBox
          :title="$t('Vues')"
          :data="datasetMetrics?.visits ?? null"
          size="sm"
          type="line"
          :summary="datasetMetrics?.visitsTotal ?? null"
          :since="metricsSince"
        />
        <StatBox
          v-if="dataset.access_type === 'open'"
          :title="$t('Téléchargements')"
          :data="datasetMetrics?.downloads ?? null"
          size="sm"
          type="line"
          :summary="datasetMetrics?.downloadsTotal ?? null"
          :since="metricsSince"
        />
      </ClientOnly>
    </div>

    <div v-if="dataset.access_type === 'open'">
      <DatasetQuality :quality="dataset.quality" />
      <!-- Under the score it qualifies, not with the provenance: it is read with the score -->
      <SimpleBanner
        v-if="isQualityUnreliable"
        type="neutral"
        class="mt-2"
      >
        {{ $t("La qualité des métadonnées peut être trompeuse car les métadonnées de la source originale peuvent avoir été perdues lors de leur récupération. Nous travaillons actuellement à améliorer la situation.") }}
      </SimpleBanner>
    </div>

    <DescriptionList
      v-if="badges.length > 0"
      single-column
    >
      <div>
        <DescriptionListTerm>
          <HelpToggletip
            class="flex"
            :label="$t('Label')"
            :button-props="{ 'data-testid': 'label-toggletip-button' }"
          >
            <template #toggletip>
              <section
                class="flex flex-col gap-3"
                data-testid="label-toggletip-content"
              >
                <p class="m-0 text-sm/[22px] font-semibold text-gray-title">
                  {{ $t("Label") }}
                </p>
                <p class="m-0 text-sm/[22px] text-gray-title">
                  {{
                    $t(
                      "Certains jeux de données bénéficient d’un ou plusieurs labels reconnus au niveau national, européen ou international.",
                    )
                  }}
                  {{
                    $t(
                      "Ces labels peuvent signaler une valeur réglementaire ou une importance stratégique.",
                    )
                  }}
                </p>
                <p
                  v-if="config.public.guidesLabelsUrl"
                  class="m-0 text-sm/[22px] font-medium"
                >
                  <a
                    :href="config.public.guidesLabelsUrl"
                    class="metadata-link"
                  >
                    {{ $t("Voir les labels de données") }}
                  </a>
                </p>
              </section>
            </template>
          </HelpToggletip>
        </DescriptionListTerm>
        <DescriptionListDetails
          class="flex flex-wrap gap-1"
          data-testid="label-list"
        >
          <LabelTag
            v-for="badge in badges"
            :key="badge.kind"
            :badge
            :url="`/datasets/search?badge=${badge.kind}`"
          />
        </DescriptionListDetails>
      </div>
    </DescriptionList>

    <AccessRequestButton
      v-if="dataset.access_type !== 'open'"
      :object="dataset"
    />

    <!-- One banner for everything about where the dataset comes from, rather than
         up to three stacked banners -->
    <SimpleBanner
      v-if="(dataset.harvest && 'remote_url' in dataset.harvest) || dataset.extras['transport:url'] || ecologieUrl"
      type="neutral"
    >
      <p v-if="dataset.harvest && 'remote_url' in dataset.harvest">
        {{ $t("Ce jeu de données provient d'un portail externe.") }}
        <!-- eslint-disable-next-line vue/singleline-html-element-content-newline, vue/max-attributes-per-line -->
        <CdataLink :to="dataset.harvest.remote_url as string" rel="ugc nofollow noopener" external>{{ $t("Voir la source originale") }}</CdataLink>.
      </p>
      <TranslationT
        v-if="dataset.extras['transport:url']"
        keypath="Consulter ce jeu de données sur {link} pour bénéficier d'informations supplémentaires : validations, visualisations, etc."
        tag="p"
      >
        <template #link>
          <CdataLink :href="dataset.extras['transport:url']">
            {{ $t("le Point d'Accès National aux données de mobilités") }}
          </CdataLink>
        </template>
      </TranslationT>
      <TranslationT
        v-if="ecologieUrl"
        keypath="Consulter ce jeu de données sur {link} pour bénéficier d'informations supplémentaires : métadonnées enrichies, visualisations, etc."
        tag="p"
      >
        <template #link>
          <!-- eslint-disable-next-line vue/singleline-html-element-content-newline -->
          <CdataLink :href="ecologieUrl">ecologie.data.gouv.fr</CdataLink>
        </template>
      </TranslationT>
    </SimpleBanner>
  </MetadataSidebar>
</template>

<script setup lang="ts">
import { DatasetQuality, DescriptionList, DescriptionListDetails, DescriptionListTerm, FormattedDate, HelpToggletip, isDeletedUser, LabelTag, MetadataSidebar, SimpleBanner, StatBox, TranslationT, useMetrics, type DatasetV2WithFullObject, type TranslatedBadge } from '@datagouv/components-next'
import AccessRequestButton from '~/components/AccessTypes/AccessRequestButton.vue'
import AccessTypePanel from '~/components/AccessTypes/AccessTypePanel.vue'
import ContactPoint from '~/components/ContactPoint.vue'
import OrganizationIdentity from '~/components/Organization/OrganizationIdentity.vue'
import UserIdentity from '~/components/User/UserIdentity.vue'

// Side metadata of a dataset page. Also shown on /design/metadata: the design page and
// the dataset pages render this same component, so they cannot drift apart.
const props = defineProps<{
  dataset: DatasetV2WithFullObject
}>()

const config = useRuntimeConfig()
const siteConfig = useSiteConfig()

const isQualityUnreliable = computed(() => {
  if (!props.dataset.harvest) return false
  if (!props.dataset.harvest.backend) return false

  return config.public.harvestBackendsForHidingQuality.includes(
    props.dataset.harvest.backend,
  )
})

const hasContactPointsWithSpecificRole = computed(() => {
  return props.dataset.contact_points.some(
    contactPoint => contactPoint.role !== 'contact',
  )
})

// ecologie.data.gouv.fr shows indicators and the datasets of its universe, both
// flagged by an extra. Indicators win.
const ecologieUrl = computed(() => {
  const base = `https://${siteConfig.url.includes('demo') ? 'demo.' : ''}ecologie.data.gouv.fr`
  if ('ecospheres-indicateurs' in props.dataset.extras) return `${base}/indicators/${props.dataset.slug}`
  if (props.dataset.extras['ecologie:universe']) return `${base}/datasets/${props.dataset.slug}`
  return null
})

// The badge labels are a reference list needed only to name the badges this
// dataset carries: most datasets carry none, and fetching it for them would be
// one request per page view for nothing.
const { data: badgeTranslations } = await useFetch('/nuxt-api/dataset-badges', {
  immediate: Boolean(props.dataset.badges?.length),
})

const badges = computed(() =>
  (props.dataset.badges ?? []).map<TranslatedBadge>(b => ({
    ...b,
    label: badgeTranslations.value?.[b.kind] ?? '',
  })),
)

const metricsSince = computed(() => {
  // max of the start of metrics computing and the creation of the dataset on the platform
  return [props.dataset.internal.created_at_internal, config.public.metricsSince].reduce((max, c) => c > max ? c : max)
})

const { getDatasetMetrics } = useMetrics()

// `server: false` keeps the call out of the render: the metrics API is a third-party service
// and its numbers are secondary to the page, so waiting for it would delay the whole page.
// The boxes disappear on `error` rather than presenting a zero the API never returned.
const { data: datasetMetrics, error: metricsError } = useAsyncData(
  // One entry per dataset: /design/metadata shows several sidebars.
  () => `dataset-metrics-${props.dataset.id}`,
  () => getDatasetMetrics(props.dataset.id),
  { lazy: true, server: false },
)
</script>
