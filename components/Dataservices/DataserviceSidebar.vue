<template>
  <aside
    class="flex w-full min-w-0 flex-col gap-6 pl-0"
  >
    <dl class="m-0 space-y-4 p-0">
      <div>
        <DescriptionListTerm>
          {{ $t('Producteur') }}
        </DescriptionListTerm>
        <DescriptionListDetails>
          <OrganizationOwner
            v-if="dataservice.organization"
            :organization="dataservice.organization"
            as="h2"
            name-size="base"
            name-color="text-gray-title"
          />
          <UserOwner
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
            :label="$t(`Copier l'URL de base de l'API`)"
            :copied-label="$t('URL copiée !')"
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
            class="block bg-none text-gray-title visited:text-gray-title underline decoration-1 underline-offset-3 hover:text-new-primary focus-visible:text-new-primary"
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
          {{ `${dataservice.availability} %` }}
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
            class="bg-none text-gray-title visited:text-gray-title underline decoration-1 underline-offset-3 hover:text-new-primary focus-visible:text-new-primary"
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
            class="bg-none text-gray-title visited:text-gray-title underline decoration-1 underline-offset-3 hover:text-new-primary focus-visible:text-new-primary"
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
          <!-- On the API page, the Swagger opens in the page below, as on main; elsewhere (design
               page), a plain link to the machine documentation. -->
          <button
            v-if="onOpenSwagger"
            type="button"
            class="inline-flex items-center gap-1 text-left text-gray-title underline decoration-1 underline-offset-3 hover:text-new-primary focus-visible:text-new-primary"
            @click="onOpenSwagger"
          >
            {{ $t('Consulter le Swagger') }}
            <RiArrowDownSLine
              class="size-4 shrink-0"
              aria-hidden="true"
            />
          </button>
          <CdataLink
            v-else
            :href="dataservice.machine_documentation_url"
            external
            rel="ugc nofollow noopener"
            class="bg-none text-gray-title visited:text-gray-title underline decoration-1 underline-offset-3 hover:text-new-primary focus-visible:text-new-primary"
          >
            {{ $t('Swagger / OpenAPI') }}
          </CdataLink>
        </DescriptionListDetails>
      </div>
    </dl>

    <DataserviceQuality
      v-if="dataservice.quality"
      :quality="dataservice.quality"
      hide-warnings
    />
    <AccessRequestButton :object="dataservice" />
  </aside>
</template>

<script setup lang="ts">
import { DataserviceQuality, DescriptionListDetails, DescriptionListTerm, TechnicalValue, type Dataservice } from '@datagouv/components-next'
import { RiArrowDownSLine } from '@remixicon/vue'
import AccessRequestButton from '~/components/AccessTypes/AccessRequestButton.vue'
import AccessTypePanel from '~/components/AccessTypes/AccessTypePanel.vue'
import CdataLink from '~/components/CdataLink.vue'
import ContactPoint from '~/components/ContactPoint.vue'
import OrganizationOwner from '~/components/OrganizationOwner.vue'
import UserOwner from '~/components/UserOwner.vue'

// Side metadata of a dataservice page. Also shown on /design/metadata: the design page and
// the dataservice pages render this same component, so they cannot drift apart.
defineProps<{
  dataservice: Dataservice
  // Declared as a prop so the sidebar knows whether the page shows the Swagger below.
  onOpenSwagger?: () => void
}>()
</script>
