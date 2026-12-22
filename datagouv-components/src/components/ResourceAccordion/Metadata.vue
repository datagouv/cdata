<script setup lang="ts">
import { computed } from 'vue'
import type { Resource } from '../../types/resources'
import DescriptionList from '../DescriptionList.vue'
import DescriptionListDetails from '../DescriptionListDetails.vue'
import DescriptionListTerm from '../DescriptionListTerm.vue'
import FormattedDate from '../FormattedDate.vue'
import { filesize } from '../../functions/helpers'
import ExtraAccordion from '../ExtraAccordion.vue'
import TechnicalValue from '../TechnicalValue.vue'
import MetadataEmptyValue from '../MetadataEmptyValue.vue'
import HelpToggletip from '../HelpToggletip.vue'
import { getResourceLabel, getResourceFilesize } from '../../functions/resources'
import { useTranslation } from '../../composables/useTranslation'

const props = defineProps<{
  resource: Resource
  // How a tabular file is written, as the Tabular API detected it: given by the explorer,
  // which has the file's profile. Left out when unknown.
  encoding?: string | null
  separator?: string | null
}>()

const resourceFilesize = computed(() => getResourceFilesize(props.resource))

const { t } = useTranslation()

const SEPARATORS: Record<string, string> = { ',': 'virgule', ';': 'point-virgule', '\t': 'tabulation', '|': 'barre verticale' }
const separatorLabel = computed(() => {
  if (!props.separator) return null
  return SEPARATORS[props.separator] ? t(SEPARATORS[props.separator]!) : t('« {separator} »', { separator: props.separator })
})
</script>

<template>
  <div class="grid min-w-0 grid-cols-1 items-start gap-x-6 gap-y-4 sm:grid-cols-2">
    <!-- One column per list: the two lists make the two columns of the grid. -->
    <DescriptionList
      single-column
      class="min-w-0"
    >
      <div class="min-w-0">
        <DescriptionListTerm>{{ t('Identifiant') }}</DescriptionListTerm>
        <DescriptionListDetails>
          <TechnicalValue
            :value="resource.id"
            :description="t(`l'identifiant de « {title} »`, { title: resource.title })"
          />
        </DescriptionListDetails>
      </div>
      <div class="min-w-0">
        <DescriptionListTerm>{{ t('URL') }}</DescriptionListTerm>
        <DescriptionListDetails>
          <!-- No copy: this URL changes with each update, the stable URL below is the one to reuse. -->
          <TechnicalValue
            :value="resource.url"
            :href="resource.url"
            rel="ugc nofollow noopener"
          />
        </DescriptionListDetails>
      </div>
      <div class="min-w-0">
        <DescriptionListTerm>
          <HelpToggletip
            class="flex"
            :label="t('URL stable')"
          >
            <template #toggletip>
              <section class="flex flex-col gap-3 text-sm/[22px] text-gray-title">
                <p class="m-0 font-semibold">
                  {{ t('URL stable') }}
                </p>
                <p class="m-0">
                  {{ t(`Cette URL redirige toujours vers la dernière version du fichier. L'URL du fichier, elle, change à chaque mise à jour : privilégiez l'URL stable pour partager la ressource ou l'utiliser dans un script.`) }}
                </p>
              </section>
            </template>
          </HelpToggletip>
        </DescriptionListTerm>
        <DescriptionListDetails>
          <TechnicalValue
            :value="resource.latest"
            :href="resource.latest"
            :description="t(`l'URL stable de « {title} »`, { title: resource.title })"
          />
        </DescriptionListDetails>
      </div>
      <div class="min-w-0">
        <DescriptionListTerm>{{ t('Somme de contrôle') }}</DescriptionListTerm>
        <DescriptionListDetails>
          <TechnicalValue
            v-if="resource.checksum"
            :value="`${resource.checksum.type}:${resource.checksum.value}`"
            :copy-text="resource.checksum.value"
            :description="t('la somme de contrôle de « {title} »', { title: resource.title })"
          />
          <MetadataEmptyValue v-else />
        </DescriptionListDetails>
      </div>
    </DescriptionList>
    <DescriptionList
      single-column
      class="min-w-0"
    >
      <div class="min-w-0">
        <DescriptionListTerm>{{ t('Date de création') }}</DescriptionListTerm>
        <DescriptionListDetails>
          <FormattedDate :date="resource.created_at" />
        </DescriptionListDetails>
      </div>
      <div class="min-w-0">
        <DescriptionListTerm>{{ t('Dernière mise à jour') }}</DescriptionListTerm>
        <DescriptionListDetails>
          <FormattedDate :date="resource.last_modified" />
        </DescriptionListDetails>
      </div>
      <div class="min-w-0">
        <DescriptionListTerm>{{ t('Taille') }}</DescriptionListTerm>
        <DescriptionListDetails>
          <template v-if="resourceFilesize !== null">
            {{ filesize(resourceFilesize) }}
          </template>
          <MetadataEmptyValue v-else />
        </DescriptionListDetails>
      </div>
      <div class="min-w-0">
        <DescriptionListTerm>{{ t('Type') }}</DescriptionListTerm>
        <DescriptionListDetails>
          {{ getResourceLabel(resource.type) }}
        </DescriptionListDetails>
      </div>
      <div class="min-w-0">
        <DescriptionListTerm>{{ t('Type MIME') }}</DescriptionListTerm>
        <DescriptionListDetails>
          <TechnicalValue
            v-if="resource.mime"
            :value="resource.mime"
          />
          <MetadataEmptyValue v-else />
        </DescriptionListDetails>
      </div>
      <div
        v-if="encoding"
        class="min-w-0"
      >
        <DescriptionListTerm>{{ t('Encodage') }}</DescriptionListTerm>
        <DescriptionListDetails>
          <TechnicalValue :value="encoding" />
        </DescriptionListDetails>
      </div>
      <div
        v-if="separatorLabel"
        class="min-w-0"
      >
        <DescriptionListTerm>{{ t('Séparateur') }}</DescriptionListTerm>
        <DescriptionListDetails>
          {{ separatorLabel }}
        </DescriptionListDetails>
      </div>
    </DescriptionList>
    <ExtraAccordion
      class="mt-4 border-y border-gray-default py-4 sm:col-span-2"
      :button-text="t('Voir les extras')"
      :title-text="t('Extras de la ressource')"
      title-level="h4"
      :extra="resource.extras"
    />
  </div>
</template>
