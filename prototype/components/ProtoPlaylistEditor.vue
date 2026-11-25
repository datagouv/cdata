<!-- PROTOTYPE pages-playlists : formulaire d’une playlist (P1.2-3, RG-7, RG-8, RG-9, CL-8).
     Composé de l’existant : InputGroup, ObjectsSelectorModal des pages éditoriales, cartes d’objets. -->
<template>
  <div class="space-y-6">
    <div class="p-6 bg-white">
      <InputGroup
        v-model="content.name"
        :label="$t('Titre')"
        :required="true"
        :spellcheck="false"
        :error-text="errors.name"
        :has-error="!!errors.name"
      />
      <InputGroup
        v-model="content.description"
        :label="$t('Description')"
        :hint-text="$t('Facultative.')"
        type="markdown"
      />
    </div>

    <div class="p-6 bg-white">
      <h2 class="text-sm font-bold uppercase mb-1">
        {{ $t('{n} éléments | {n} élément | {n} éléments', content.elements.length) }}
      </h2>
      <p class="text-sm text-gray-medium mb-4">
        {{ $t('Jeux de données, API et réutilisations publics, de n’importe quel producteur. Faites glisser les éléments pour choisir leur ordre.') }}
      </p>

      <div
        ref="sortableRoot"
        class="space-y-4 mb-6"
      >
        <div
          v-for="(item, index) in resolved"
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
            >
              <Badge
                tone="danger"
                size="xs"
                medium
              >
                {{ $t('Indisponible') }}
              </Badge>
              <span class="ml-2">{{ $t('Cet objet a été supprimé ou est devenu privé : il est masqué aux visiteurs.') }}</span>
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
          <BrandedButton
            color="tertiary"
            :title="$t('Retirer cet élément')"
            :icon="RiDeleteBinLine"
            size="lg"
            class="shrink-0"
            keep-margins-even-without-borders
            @click="remove(index)"
          />
        </div>
      </div>

      <div class="flex flex-wrap gap-2">
        <BrandedButton
          v-for="choice in ADD_CHOICES"
          :key="choice.type"
          color="secondary"
          size="xs"
          :icon="RiAddLine"
          @click="openSelector(choice.type)"
        >
          {{ choice.label }}
        </BrandedButton>
      </div>
      <ObjectsSelectorModal
        v-model="selectorOpen"
        :type="selectorType"
        @select="add"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Badge, BrandedButton, DataserviceCard, DatasetCard, ReuseCard } from '@datagouv/components-next'
import { RiAddLine, RiDeleteBinLine, RiDraggable } from '@remixicon/vue'
import { useSortable } from '@vueuse/integrations/useSortable'
import { v4 as uuidv4 } from 'uuid'
import { toast } from 'vue-sonner'
import ObjectsSelectorModal from '~/components/Pages/ObjectsSelectorModal.vue'
import { useResolvedElements } from '~/prototype/elements'
import type { PlaylistContent, PlaylistElementClass } from '~/prototype/types'
import type { ObjectBloc } from '~/types/pages'

defineProps<{
  errors: { name?: string | null }
}>()

const content = defineModel<PlaylistContent>({ required: true })

const { t } = useTranslation()

const ADD_CHOICES: Array<{ type: ObjectBloc['class'], label: string }> = [
  { type: 'DatasetBloc', label: t('Ajouter des jeux de données') },
  { type: 'DataserviceBloc', label: t('Ajouter des API') },
  { type: 'ReuseBloc', label: t('Ajouter des réutilisations') },
]

const resolved = useResolvedElements(() => content.value.elements)

// RG-9 : ordre choisi par l’organisation, par glisser-déposer (même mécanisme qu’ObjectsSelect)
const sortableRoot = useTemplateRef('sortableRoot')
useSortable(sortableRoot, toRef(() => content.value.elements))

const selectorOpen = ref(false)
const selectorType = ref<ObjectBloc['class']>('DatasetBloc')

function openSelector(type: ObjectBloc['class']) {
  selectorType.value = type
  selectorOpen.value = true
}

function blocToElement(bloc: ObjectBloc): { class: PlaylistElementClass, id: string } {
  if (bloc.class === 'DatasetBloc') return { class: 'Dataset', id: bloc.dataset.id }
  if (bloc.class === 'DataserviceBloc') return { class: 'Dataservice', id: bloc.dataservice.id }
  return { class: 'Reuse', id: bloc.reuse.id }
}

// Ajout en fin de liste ; un objet déjà présent n’est pas ajouté une seconde fois (CL-8)
function add(blocs: Array<ObjectBloc>) {
  let duplicates = 0
  for (const bloc of blocs) {
    const element = blocToElement(bloc)
    if (content.value.elements.some(e => e.element?.class === element.class && e.element.id === element.id)) {
      duplicates++
      continue
    }
    content.value.elements.push({ id: uuidv4(), tags: [], extras: {}, element })
  }
  if (duplicates) toast.info(t('{n} éléments déjà présents n’ont pas été ajoutés. | {n} élément déjà présent n’a pas été ajouté. | {n} éléments déjà présents n’ont pas été ajoutés.', duplicates))
}

function remove(index: number) {
  content.value.elements.splice(index, 1)
}
</script>
