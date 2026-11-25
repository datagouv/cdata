<!-- PROTOTYPE pages-playlists : formulaire d’une playlist (P1.2-3, RG-7, RG-8, RG-9, CL-8), avec des sections facultatives
     (titre, description) pour regrouper les éléments. Composé de l’existant : InputGroup, ObjectsSelectorModal, cartes d’objets. -->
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
      <p class="text-sm text-gray-medium mb-6">
        {{ $t('Jeux de données, API et réutilisations publics, de n’importe quel producteur. Faites glisser les éléments pour choisir leur ordre, et regroupez-les en sections si besoin.') }}
      </p>

      <!-- P6.3 : signalement aux membres, avec le nombre d’éléments que les visiteurs ne voient pas -->
      <SimpleBanner
        v-if="unavailableCount"
        type="warning"
        class="mb-6"
        data-testid="unavailable-summary"
      >
        <p class="font-bold mb-1">
          {{ $t('{n} éléments indisponibles | {n} élément indisponible | {n} éléments indisponibles', unavailableCount) }}
        </p>
        <p class="mb-0 text-sm">
          {{ $t('Les visiteurs voient {shown} éléments sur {total}. Un objet supprimé ou passé en privé par son producteur réapparaît de lui-même s’il redevient public ; vous pouvez aussi le retirer.', { shown: content.elements.length - unavailableCount, total: content.elements.length }) }}
        </p>
      </SimpleBanner>

      <div class="space-y-6">
        <template
          v-for="(group, index) in groups"
          :key="group.section?.id ?? 'sans-section'"
        >
          <!-- Éléments sans section, avant la première section -->
          <div v-if="!group.section">
            <p
              v-if="content.sections.length"
              class="text-sm font-bold mb-3"
            >
              {{ $t('Sans section') }}
            </p>
            <ProtoPlaylistEditorGroup
              :items="group.items"
              :section-id="null"
              :sections="content.sections"
              @reorder="(ids) => reorder(null, ids)"
              @move="move"
              @remove="remove"
              @add="(type) => openSelector(type, null)"
            />
          </div>

          <fieldset
            v-else
            class="border border-gray-default p-4 m-0 min-w-0"
          >
            <legend class="sr-only">
              {{ $t('Section {n}', { n: sectionNumber(index) }) }}
            </legend>
            <div class="flex flex-wrap items-start justify-between gap-2 mb-2">
              <p class="text-xs font-bold uppercase text-gray-medium m-0">
                {{ $t('Section {n}', { n: sectionNumber(index) }) }}
              </p>
              <div class="flex gap-1">
                <BrandedButton
                  color="tertiary"
                  size="xs"
                  :icon="RiArrowUpLine"
                  :title="$t('Monter la section')"
                  :disabled="sectionNumber(index) === 1"
                  icon-only
                  @click="moveSection(group.section.id, -1)"
                />
                <BrandedButton
                  color="tertiary"
                  size="xs"
                  :icon="RiArrowDownLine"
                  :title="$t('Descendre la section')"
                  :disabled="sectionNumber(index) === content.sections.length"
                  icon-only
                  @click="moveSection(group.section.id, 1)"
                />
                <BrandedButton
                  color="tertiary"
                  size="xs"
                  :icon="RiDeleteBinLine"
                  :title="$t('Supprimer la section')"
                  icon-only
                  @click="removeSection(group.section.id)"
                />
              </div>
            </div>
            <InputGroup
              v-model="sectionOf(group.section.id).title"
              :label="$t('Titre de la section')"
              :required="true"
              :error-text="errors.sections && !group.section.title.trim() ? $t('Le titre de la section est obligatoire.') : null"
              :has-error="!!errors.sections && !group.section.title.trim()"
            />
            <InputGroup
              v-model="sectionOf(group.section.id).description"
              :label="$t('Description de la section')"
              :hint-text="$t('Facultative.')"
              type="textarea"
            />
            <ProtoPlaylistEditorGroup
              :items="group.items"
              :section-id="group.section.id"
              :sections="content.sections"
              @reorder="(ids) => reorder(group.section!.id, ids)"
              @move="move"
              @remove="remove"
              @add="(type) => openSelector(type, group.section!.id)"
            />
          </fieldset>
        </template>
      </div>

      <BrandedButton
        class="mt-6"
        color="secondary"
        size="xs"
        :icon="RiFolderAddLine"
        @click="addSection"
      >
        {{ $t('Ajouter une section') }}
      </BrandedButton>

      <ObjectsSelectorModal
        v-model="selectorOpen"
        :type="selectorType"
        @select="add"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { BrandedButton, SimpleBanner } from '@datagouv/components-next'
import { RiArrowDownLine, RiArrowUpLine, RiDeleteBinLine, RiFolderAddLine } from '@remixicon/vue'
import { v4 as uuidv4 } from 'uuid'
import { toast } from 'vue-sonner'
import ObjectsSelectorModal from '~/components/Pages/ObjectsSelectorModal.vue'
import ProtoPlaylistEditorGroup from '~/prototype/components/ProtoPlaylistEditorGroup.vue'
import { useResolvedElements } from '~/prototype/elements'
import { flattenGroups, groupBySection } from '~/prototype/sections'
import type { PlaylistContent, PlaylistElement, PlaylistElementClass } from '~/prototype/types'
import type { ObjectBloc } from '~/types/pages'

defineProps<{
  errors: { name?: string | null, sections?: boolean }
}>()

const content = defineModel<PlaylistContent>({ required: true })

const { t } = useTranslation()

const resolved = useResolvedElements(() => content.value.elements)
const groups = computed(() => groupBySection(resolved.value, content.value.sections, item => item.element))
const unavailableCount = computed(() => resolved.value.filter(item => item.state === 'unavailable').length)

function sectionNumber(groupIndex: number) {
  return groups.value[0]?.section ? groupIndex + 1 : groupIndex
}

function sectionOf(id: string) {
  return content.value.sections.find(section => section.id === id)!
}

// Remet la liste à plat dans l’ordre des sections (les éléments d’une section se suivent)
function normalize(elements: Array<PlaylistElement>) {
  content.value.elements = flattenGroups(groupBySection(elements, content.value.sections, element => element))
}

function reorder(sectionId: string | null, ids: Array<string>) {
  const inGroup = (element: PlaylistElement) => (element.extras.section ?? null) === sectionId || (sectionId === null && !content.value.sections.some(s => s.id === element.extras.section))
  const byId = new Map(content.value.elements.map(element => [element.id, element]))
  const others = content.value.elements.filter(element => !inGroup(element))
  normalize([...others, ...ids.map(id => byId.get(id)!)])
}

function move(elementId: string, sectionId: string | null) {
  const element = content.value.elements.find(e => e.id === elementId)
  if (!element) return
  // L’élément déplacé passe en fin de sa nouvelle section
  normalize([...content.value.elements.filter(e => e.id !== elementId), { ...element, extras: { ...element.extras, section: sectionId } }])
}

function remove(elementId: string) {
  content.value.elements = content.value.elements.filter(e => e.id !== elementId)
}

function addSection() {
  content.value.sections.push({ id: uuidv4(), title: '', description: '' })
}

function moveSection(id: string, direction: -1 | 1) {
  const index = content.value.sections.findIndex(section => section.id === id)
  const target = index + direction
  if (target < 0 || target >= content.value.sections.length) return
  const sections = [...content.value.sections]
  ;[sections[index], sections[target]] = [sections[target]!, sections[index]!]
  content.value.sections = sections
  normalize(content.value.elements)
}

// Supprimer une section garde ses éléments, sans section
function removeSection(id: string) {
  content.value.sections = content.value.sections.filter(section => section.id !== id)
  normalize(content.value.elements.map(e => e.extras.section === id ? { ...e, extras: { ...e.extras, section: null } } : e))
}

const selectorOpen = ref(false)
const selectorType = ref<ObjectBloc['class']>('DatasetBloc')
const selectorSection = ref<string | null>(null)

function openSelector(type: ObjectBloc['class'], sectionId: string | null) {
  selectorType.value = type
  selectorSection.value = sectionId
  selectorOpen.value = true
}

function blocToElement(bloc: ObjectBloc): { class: PlaylistElementClass, id: string } {
  if (bloc.class === 'DatasetBloc') return { class: 'Dataset', id: bloc.dataset.id }
  if (bloc.class === 'DataserviceBloc') return { class: 'Dataservice', id: bloc.dataservice.id }
  return { class: 'Reuse', id: bloc.reuse.id }
}

// Ajout en fin de section ; un objet déjà présent dans la playlist n’est pas ajouté une seconde fois (CL-8)
function add(blocs: Array<ObjectBloc>) {
  let duplicates = 0
  const added: Array<PlaylistElement> = []
  for (const bloc of blocs) {
    const element = blocToElement(bloc)
    if (content.value.elements.some(e => e.element?.class === element.class && e.element.id === element.id)) {
      duplicates++
      continue
    }
    added.push({ id: uuidv4(), tags: [], extras: { section: selectorSection.value }, element })
  }
  normalize([...content.value.elements, ...added])
  if (duplicates) toast.info(t('{n} éléments déjà présents n’ont pas été ajoutés. | {n} élément déjà présent n’a pas été ajouté. | {n} éléments déjà présents n’ont pas été ajoutés.', duplicates))
}
</script>
