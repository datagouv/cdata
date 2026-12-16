<template>
  <MetadataSidebar>
    <DescriptionList single-column>
      <div>
        <DescriptionListTerm>
          {{ $t('Producteur') }}
        </DescriptionListTerm>
        <DescriptionListDetails>
          <OrganizationIdentity
            v-if="dataservice.organization"
            :organization="dataservice.organization"
            as="h2"
          />
          <UserIdentity
            v-if="dataservice.owner"
            :user="dataservice.owner"
          />
        </DescriptionListDetails>
      </div>

      <div v-if="dataservice.contact_points.length">
        <DescriptionListTerm>
          {{ $t('Contact') }}
        </DescriptionListTerm>
        <DescriptionListDetails class="space-y-1">
          <ContactPoint
            v-for="contact in dataservice.contact_points"
            :key="contact.id"
            :contact
          />
        </DescriptionListDetails>
      </div>

      <!-- Lateral metadata hide their empty rows (see /design/metadata). -->
      <div v-if="dataservice.themes?.length">
        <DescriptionListTerm>
          {{ $t('Thématiques') }}
        </DescriptionListTerm>
        <DescriptionListDetails>
          <ThemeList :themes="dataservice.themes" />
        </DescriptionListDetails>
      </div>

      <AccessTypePanel :object="dataservice" />

      <div v-if="dataservice.base_api_url">
        <DescriptionListTerm>
          {{ $t(`URL de base de l'API`) }}
        </DescriptionListTerm>
        <DescriptionListDetails>
          <TechnicalValue
            :value="dataservice.base_api_url"
            :href="dataservice.base_api_url"
            rel="ugc nofollow noopener"
            :description="$t(`l'URL de base de l'API`)"
          />
        </DescriptionListDetails>
      </div>

      <div v-if="dataservice.rate_limiting || dataservice.rate_limiting_url">
        <DescriptionListTerm>
          {{ $t(`Limite d'appels`) }}
        </DescriptionListTerm>
        <DescriptionListDetails class="space-y-1">
          <span v-if="dataservice.rate_limiting">{{ dataservice.rate_limiting }}</span>
          <!-- A documentation page to read: an explicit link, no copy. -->
          <CdataLink
            v-if="dataservice.rate_limiting_url"
            :href="dataservice.rate_limiting_url"
            external
            rel="ugc nofollow noopener"
            class="block metadata-link"
          >
            {{ $t(`Consulter les limites d'appels`) }}
          </CdataLink>
        </DescriptionListDetails>
      </div>

      <div v-if="typeof dataservice.availability === 'number'">
        <DescriptionListTerm>
          {{ $t('Taux de disponibilité') }}
        </DescriptionListTerm>
        <DescriptionListDetails>
          {{ formatPercent(dataservice.availability) }}
        </DescriptionListDetails>
      </div>

      <div v-if="dataservice.business_documentation_url">
        <DescriptionListTerm>
          {{ $t('Documentation métier') }}
        </DescriptionListTerm>
        <DescriptionListDetails>
          <CdataLink
            :href="dataservice.business_documentation_url"
            external
            rel="ugc nofollow noopener"
            class="metadata-link"
            @click="$matomo.trackEvent('API', `Accéder à l'api`, 'Bouton : documentation métier')"
          >
            {{ $t('Consulter la documentation métier') }}
          </CdataLink>
        </DescriptionListDetails>
      </div>

      <div v-if="dataservice.technical_documentation_url">
        <DescriptionListTerm>
          {{ $t('Documentation technique') }}
        </DescriptionListTerm>
        <DescriptionListDetails>
          <CdataLink
            :href="dataservice.technical_documentation_url"
            external
            rel="ugc nofollow noopener"
            class="metadata-link"
          >
            {{ $t('Consulter la documentation technique') }}
          </CdataLink>
        </DescriptionListDetails>
      </div>

      <div v-if="dataservice.machine_documentation_url">
        <DescriptionListTerm>
          {{ $t('Documentation machine') }}
        </DescriptionListTerm>
        <DescriptionListDetails>
          <!-- The page shows the Swagger below the description. -->
          <button
            type="button"
            class="inline-flex items-center gap-1 text-left metadata-link"
            @click="$emit('openSwagger')"
          >
            {{ $t('Consulter le Swagger') }}
            <RiArrowDownSLine
              class="size-4 shrink-0"
              aria-hidden="true"
            />
          </button>
        </DescriptionListDetails>
      </div>
    </DescriptionList>

    <DataserviceQuality
      v-if="dataservice.quality"
      :quality="dataservice.quality"
    />
    <AccessRequestButton :object="dataservice" />
  </MetadataSidebar>
</template>

<script setup lang="ts">
import { ContactPoint, DataserviceQuality, DescriptionList, DescriptionListDetails, DescriptionListTerm, MetadataSidebar, TechnicalValue, ThemeList, type Dataservice } from '@datagouv/components-next'
import { RiArrowDownSLine } from '@remixicon/vue'
import AccessRequestButton from '~/components/AccessTypes/AccessRequestButton.vue'
import AccessTypePanel from '~/components/AccessTypes/AccessTypePanel.vue'
import CdataLink from '~/components/CdataLink.vue'
import OrganizationIdentity from '~/components/Organization/OrganizationIdentity.vue'
import UserIdentity from '~/components/User/UserIdentity.vue'

// Side metadata of a dataservice page. Also shown on /design/metadata: the design page and
// the dataservice pages render this same component, so they cannot drift apart.
defineProps<{
  dataservice: Dataservice
}>()
defineEmits<{
  openSwagger: []
}>()

const { locale } = useTranslation()

// udata gives the availability out of 100: "99,95 %" in French, "99.95%" in English.
function formatPercent(value: number) {
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 }).format(value / 100)
}
</script>
