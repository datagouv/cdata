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
import { isCommunityResource } from '../../functions/resources'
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

// A community resource is edited from the admin page of its owner, which its editors can
// reach. The site-wide page, in the sysadmin menu, is left for a resource without owner
// (its organization or user was purged): only sysadmins can edit it.
const adminUrl = computed(() => {
  const query = `?resource_id=${props.resource.id}`
  if (!isCommunityResource(props.resource)) {
    return `/admin/datasets/${props.datasetId}/files/${query}`
  }
  if (props.resource.organization) {
    return `/admin/organizations/${props.resource.organization.id}/community-resources/${query}`
  }
  if (props.resource.owner) {
    return `/admin/users/${props.resource.owner.id}/community-resources/${query}`
  }

  return `/admin/site/community-resources/${query}`
})
</script>
