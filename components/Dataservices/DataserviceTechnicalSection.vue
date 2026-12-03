<template>
  <SectionCollapse
    :title="$t('Informations techniques')"
    :button-text="$t('Voir les informations techniques')"
  >
    <DescriptionList>
      <div>
        <DescriptionListTerm>{{ $t('Identifiant') }}</DescriptionListTerm>
        <DescriptionListDetails>
          <TechnicalValue
            :value="dataservice.id"
            :label="$t(`Copier l'identifiant`)"
            :copied-label="$t('Identifiant copié !')"
          />
        </DescriptionListDetails>
      </div>
      <div>
        <DescriptionListTerm>{{ $t('Dernière mise à jour') }}</DescriptionListTerm>
        <DescriptionListDetails>
          <FormattedDate :date="dataservice.metadata_modified_at" />
        </DescriptionListDetails>
      </div>
      <div>
        <DescriptionListTerm>{{ $t('Date de création') }}</DescriptionListTerm>
        <DescriptionListDetails>
          <FormattedDate :date="dataservice.created_at" />
        </DescriptionListDetails>
      </div>
    </DescriptionList>
  </SectionCollapse>
</template>

<script setup lang="ts">
import { DescriptionList, DescriptionListDetails, DescriptionListTerm, FormattedDate, TechnicalValue, type Dataservice } from '@datagouv/components-next'
import SectionCollapse from '~/components/SectionCollapse.vue'

// Section of the Informations tab of an API. Also shown on /design/metadata: the design page and
// the API pages render this same component, so they cannot drift apart.
defineProps<{
  dataservice: Dataservice
}>()
</script>
