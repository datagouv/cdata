<!-- PROTOTYPE pages-playlists : éléments d’une section dans l’éditeur de playlist (RG-9 : ordre par glisser-déposer). -->
<template>
  <div>
    <div
      ref="sortableRoot"
      class="space-y-4"
      :class="{ 'mb-4': items.length }"
    >
      <div
        v-for="item in items"
        :key="item.element.id"
        class="flex items-center gap-2"
      >
        <BrandedButton
          color="tertiary"
          :title="$t('Faites glisser pour déplacer cet élément')"
          :icon="RiDraggable"
          size="lg"
          class="shrink-0 cursor-grab"
          keep-margins-even-without-borders
        />
        <div class="flex-1 min-w-0 pointer-events-none select-none">
          <div
            v-if="item.state === 'loading'"
            class="h-24 bg-gray-lowest animate-pulse"
          />
          <!-- P6.3 : élément indisponible, signalé aux membres dans l’édition -->
          <div
            v-else-if="item.state === 'unavailable'"
            class="p-4 border border-dashed border-gray-default text-sm"
            data-testid="unavailable-element"
          >
            <div class="flex flex-wrap items-center gap-2 mb-1">
              <Badge
                tone="danger"
                size="xs"
                medium
              >
                {{ $t('Indisponible') }}
              </Badge>
              <!-- Titre connu si l’objet est encore lisible (privé) ; sinon type et identifiant, seuls restes d’un objet supprimé -->
              <span class="font-bold">{{ unavailableLabel(item) }}</span>
            </div>
            <p class="m-0 text-gray-medium">
              {{ $t('Supprimé ou passé en privé : masqué aux visiteurs. Il réapparaîtra de lui-même s’il redevient public, ou vous pouvez le retirer.') }}
            </p>
          </div>
          <template v-else-if="item.resolved">
            <DatasetCard
              v-if="item.resolved.class === 'Dataset'"
              :dataset="item.resolved.object"
            />
            <DataserviceCard
              v-else-if="item.resolved.class === 'Dataservice'"
              :dataservice="item.resolved.object"
            />
            <ReuseCard
              v-else
              :reuse="item.resolved.object"
              horizontal
            />
          </template>
        </div>
        <div class="shrink-0 flex flex-col items-end gap-1">
          <template v-if="sections.length">
            <label
              class="sr-only"
              :for="`section-${item.element.id}`"
            >{{ $t('Section de cet élément') }}</label>
            <select
              :id="`section-${item.element.id}`"
              class="fr-select text-xs !py-1 !w-40"
              :value="sectionId ?? ''"
              @change="$emit('move', item.element.id, ($event.target as HTMLSelectElement).value || null)"
            >
              <option value="">
                {{ $t('Sans section') }}
              </option>
              <option
                v-for="section in sections"
                :key="section.id"
                :value="section.id"
              >
                {{ section.title || $t('Section sans titre') }}
              </option>
            </select>
          </template>
          <BrandedButton
            color="tertiary"
            :title="$t('Retirer cet élément')"
            :icon="RiDeleteBinLine"
            size="lg"
            keep-margins-even-without-borders
            @click="$emit('remove', item.element.id)"
          />
        </div>
      </div>
    </div>

    <div class="flex flex-wrap gap-2">
      <BrandedButton
        v-for="choice in ADD_CHOICES"
        :key="choice.type"
        color="secondary"
        size="xs"
        :icon="RiAddLine"
        @click="$emit('add', choice.type)"
      >
        {{ choice.label }}
      </BrandedButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Badge, BrandedButton, DataserviceCard, DatasetCard, ReuseCard } from '@datagouv/components-next'
import { RiAddLine, RiDeleteBinLine, RiDraggable } from '@remixicon/vue'
import { moveArrayElement, useSortable } from '@vueuse/integrations/useSortable'
import type { SortableEvent } from 'sortablejs'
import type { PlaylistElementClass, PlaylistSection, ResolvedElement } from '~/prototype/types'
import type { ObjectBloc } from '~/types/pages'

const props = defineProps<{
  items: Array<ResolvedElement>
  sectionId: string | null
  sections: Array<PlaylistSection>
}>()

const emit = defineEmits<{
  reorder: [Array<string>]
  move: [string, string | null]
  remove: [string]
  add: [ObjectBloc['class']]
}>()

const { t } = useTranslation()

const CLASS_LABELS: Record<PlaylistElementClass, string> = {
  Dataset: t('Jeu de données'),
  Dataservice: t('API'),
  Reuse: t('Réutilisation'),
}

function unavailableLabel(item: ResolvedElement) {
  if (item.resolved) return `${CLASS_LABELS[item.resolved.class]} « ${item.resolved.object.title} »`
  if (item.element.element) return `${CLASS_LABELS[item.element.element.class]} ${item.element.element.id}`
  return t('Objet supprimé')
}

const ADD_CHOICES: Array<{ type: ObjectBloc['class'], label: string }> = [
  { type: 'DatasetBloc', label: t('Ajouter des jeux de données') },
  { type: 'DataserviceBloc', label: t('Ajouter des API') },
  { type: 'ReuseBloc', label: t('Ajouter des réutilisations') },
]

// Même mécanisme qu’ObjectsSelect ; le nouvel ordre remonte à l’éditeur qui reconstruit la liste à plat.
const sortableRoot = useTemplateRef('sortableRoot')
useSortable(sortableRoot, computed(() => props.items), {
  onUpdate(event: SortableEvent) {
    const ids = props.items.map(item => item.element.id)
    moveArrayElement(ids, event.oldIndex!, event.newIndex!, event)
    emit('reorder', ids)
  },
})
</script>
