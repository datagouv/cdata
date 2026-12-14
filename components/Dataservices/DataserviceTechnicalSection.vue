<template>
  <MetadataSection
    :title="$t('Informations techniques')"
    title-tag="h2"
  >
    <DescriptionList>
      <div>
        <DescriptionListTerm>{{ $t('Identifiant') }}</DescriptionListTerm>
        <DescriptionListDetails>
          <TechnicalValue
            :value="dataservice.id"
            :description="$t(`l'identifiant`)"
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
  </MetadataSection>
</template>

<script setup lang="ts">
import { DescriptionList, DescriptionListDetails, DescriptionListTerm, FormattedDate, MetadataSection, TechnicalValue, type Dataservice } from '@datagouv/components-next'

// Section of the Informations tab of an API. Also shown on /design/metadata: the design page and
// the API pages render this same component, so they cannot drift apart.
defineProps<{
  dataservice: Dataservice
}>()
</script>
