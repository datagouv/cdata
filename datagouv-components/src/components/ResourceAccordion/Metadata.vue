<script setup lang="ts">
import { computed } from 'vue'
import type { Resource } from '../../types/resources'
import DescriptionList from '../DescriptionList.vue'
import DescriptionListDetails from '../DescriptionListDetails.vue'
import DescriptionListTerm from '../DescriptionListTerm.vue'
import FormattedDate from '../FormattedDate.vue'
import { filesize } from '../../functions/helpers'
import MetadataExtras from '../MetadataExtras.vue'
import TechnicalValue from '../TechnicalValue.vue'
import MetadataEmptyValue from '../MetadataEmptyValue.vue'
import HelpToggletip from '../HelpToggletip.vue'
import { getResourceLabel, getResourceFilesize } from '../../functions/resources'
import { useTranslation } from '../../composables/useTranslation'

const props = defineProps<{
  resource: Resource
}>()

const resourceFilesize = computed(() => getResourceFilesize(props.resource))

const { t } = useTranslation()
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
            :label="t(`Copier l'identifiant`)"
            :copied-label="t('Identifiant copié !')"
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
            :label="t(`Copier l'URL stable`)"
            :copied-label="t('URL stable copiée !')"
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
            :label="t('Copier la somme de contrôle')"
            :copied-label="t('Somme de contrôle copiée !')"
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
          <template v-if="resource.type">
            {{ getResourceLabel(resource.type) }}
          </template>
          <MetadataEmptyValue v-else />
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
    </DescriptionList>
    <MetadataExtras
      class="mt-4 border-y border-gray-default py-4 sm:col-span-2"
      :button-text="t('Voir les extras')"
      :title-text="t('Extras de la ressource')"
      title-level="h4"
      :extra="resource.extras"
    />
  </div>
</template>
