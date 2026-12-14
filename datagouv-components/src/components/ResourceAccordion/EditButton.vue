<template>
  <BrandedButton
    :href="adminUrl"
    icon-only
    :icon="RiPencilLine"
    color="warning"
    :disabled="!!disabledReason"
    :title="disabledReason ?? t('Éditer le fichier')"
    data-testid="edit-button"
  />
</template>

<script setup lang="ts">
import { RiPencilLine } from '@remixicon/vue'
import { computed } from 'vue'
import BrandedButton from '../BrandedButton.vue'
import { useTranslation } from '../../composables/useTranslation'
import type { CommunityResource, Resource } from '../../types/resources'

type Props = {
  datasetId: string
  resource: Resource | CommunityResource
  disabledReason?: string | null
}

const props = withDefaults(defineProps<Props>(), {
  disabledReason: null,
})

const { t } = useTranslation()

// A community resource is edited from the admin page of its owner: the site-wide page
// lists every community resource and is meant for sysadmins only.
const adminUrl = computed(() => {
  const query = `?resource_id=${props.resource.id}`
  if ('organization' in props.resource && props.resource.organization) {
    return `/admin/organizations/${props.resource.organization.id}/community-resources/${query}`
  }
  if ('owner' in props.resource && props.resource.owner) {
    return `/admin/users/${props.resource.owner.id}/community-resources/${query}`
  }

  return `/admin/datasets/${props.datasetId}/files/${query}`
})
</script>
