<!-- PROTOTYPE pages-playlists : page d’organisation, page à part entière (P2.5, P5, RG-3, RG-4, RG-10).
     Hors de la page d’organisation (ni en-tête ni onglets), sur le modèle des pages éditoriales (PostView, mode avec en-tête).
     Les membres modifient le contenu sur la page elle-même, comme la présentation d’organisation :
     bascule « Modifier / Prévisualiser », barre de sauvegarde avec l’interrupteur de publication.
     Le titre, l’URL et la description se modifient dans les paramètres de la page (administration simulée), comme pour un article. -->
<template>
  <ClientOnly>
    <div
      v-if="!store.ready.value"
      class="container py-12"
    />
    <div
      v-else-if="!page || !organization"
      class="container py-12"
    >
      <h1 class="text-xl font-bold">
        {{ $t('Cette page n’existe pas ou n’est pas publiée.') }}
      </h1>
    </div>
    <div v-else>
      <div class="container">
        <div class="flex flex-wrap items-center gap-x-4">
          <Breadcrumb class="flex-1">
            <BreadcrumbItem to="/">
              {{ $t('Accueil') }}
            </BreadcrumbItem>
            <BreadcrumbItem to="/organizations">
              {{ $t('Organisations') }}
            </BreadcrumbItem>
            <BreadcrumbItem :to="`/organizations/${organization.slug}`">
              {{ organization.name }}
            </BreadcrumbItem>
            <BreadcrumbItem :to="`/organizations/${organization.slug}/pages`">
              {{ $t('Pages') }}
            </BreadcrumbItem>
            <BreadcrumbItem>{{ content.name }}</BreadcrumbItem>
          </Breadcrumb>

          <!-- Comme la présentation d’organisation, réservé aux membres (RG-2) -->
          <div
            v-if="isMember"
            class="flex flex-wrap items-center gap-2"
          >
            <SegmentedControl
              v-model="mode"
              data-testid="page-mode-switch"
              :options="[
                { value: 'edit', label: $t('Modifier'), icon: RiEditLine },
                { value: 'preview', label: $t('Prévisualiser'), icon: RiEyeLine },
              ]"
            />
            <BrandedButton
              size="xs"
              color="secondary"
              :icon="RiSettings3Line"
              :href="settingsUrl"
            >
              {{ $t('Paramètres') }}
            </BrandedButton>
          </div>
        </div>
      </div>

      <div class="mb-24">
        <div class="container">
          <!-- États vus des seuls membres : brouillon (RG-3), brouillon de version (RG-4), publication refusée (RG-10) -->
          <template v-if="isMember">
            <SimpleBanner
              v-if="publishError"
              type="warning"
              class="mb-6"
            >
              <p class="mb-2">
                {{ publishError }}
              </p>
              <BrandedButton
                size="xs"
                color="secondary"
                :href="settingsUrl"
              >
                {{ $t('Ouvrir les paramètres') }}
              </BrandedButton>
            </SimpleBanner>
            <SimpleBanner
              v-if="page.published && page.draft"
              type="warning"
              class="mb-6"
            >
              <p class="font-bold mb-1">
                {{ $t('Modifications non publiées') }}
              </p>
              <p class="mb-3 text-sm">
                {{ $t('Vous voyez vos modifications. Les visiteurs voient toujours la version en ligne, publiée le {date}. Pour la remplacer, activez « Publier les modifications » dans la barre du bas, puis sauvegardez.', { date: formatDate(page.published) }) }}
              </p>
              <BrandedButton
                size="xs"
                color="secondary"
                @click="discard"
              >
                {{ $t('Abandonner les modifications') }}
              </BrandedButton>
            </SimpleBanner>
            <SimpleBanner
              v-else-if="!page.published"
              type="gray"
              class="mb-6"
            >
              {{ $t('Brouillon : seuls les membres de l’organisation voient cette page. Pour la publier, cliquez sur « Modifier », activez « Publier la page » dans la barre du bas, puis sauvegardez.') }}
            </SimpleBanner>
          </template>

          <!-- En-tête des pages éditoriales (PostView) -->
          <div class="max-w-4xl">
            <h1 class="text-4.5xl font-extrabold text-gray-title mb-0">
              {{ content.name }}
            </h1>
            <TranslationT
              v-if="page.published"
              tag="p"
              class="text-xs mt-2 mb-0"
              keypath="Publiée par {organization} le {date}"
            >
              <template #organization>
                <NuxtLink :to="`/organizations/${organization.slug}`">{{ organization.name }}</NuxtLink>
              </template>
              <template #date>
                <FormattedDate :date="page.published" />
              </template>
            </TranslationT>
            <p
              v-else
              class="text-xs mt-2 mb-0"
            >
              {{ $t('Pas encore publiée') }}
            </p>
            <p
              v-if="content.headline"
              class="mt-4 mb-6"
            >
              {{ content.headline }}
            </p>
          </div>
        </div>

        <div class="pt-24">
          <!-- RG-11, écart : mêmes exclusions que la présentation d’organisation (pas de sections colorées) -->
          <EditoBlocs
            :key="`${page.id}-${version}`"
            :blocs="content.blocs"
            :editable="isMember"
            hide-edit-button
            for-organization
            :empty-cta-label="isMember ? $t('Composer la page') : undefined"
            :on-save="onSave"
          >
            <template #save-extra>
              <!-- P2.4 : publication depuis la barre de sauvegarde, comme la présentation d’organisation -->
              <ToggleSwitch
                v-model="wantPublished"
                :label="page.published ? $t('Publier les modifications') : $t('Publier la page')"
                :label-true="page.published ? $t('Remplaceront la version en ligne') : $t('Sera publiée')"
                :label-false="page.published ? $t('Resteront non publiées') : $t('Restera en brouillon')"
              />
            </template>
            <template #empty>
              <img
                src="/illustrations/journal.svg"
                class="h-20"
                alt=""
              >
              <p class="fr-text--bold fr-my-3v">
                {{ $t('Composez votre page') }}
              </p>
              <p class="text-sm text-gray-medium mb-4 max-w-prose text-pretty">
                {{ $t('Ajoutez des blocs de texte, des liens, des images ou des jeux de données. La page ne sera visible par le public qu’une fois publiée.') }}
              </p>
            </template>
          </EditoBlocs>
        </div>
      </div>
    </div>
  </ClientOnly>
</template>

<script setup lang="ts">
import { BrandedButton, FormattedDate, SegmentedControl, SimpleBanner, TranslationT, useFormatDate } from '@datagouv/components-next'
import { RiEditLine, RiEyeLine, RiSettings3Line } from '@remixicon/vue'
import { toast } from 'vue-sonner'
import Breadcrumb from '~/components/Breadcrumb/Breadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ToggleSwitch from '~/components/Form/ToggleSwitch.vue'
import EditoBlocs from '~/components/Pages/EditoBlocs.vue'
import { checkPage, cleanPage } from '~/prototype/pageRules'
import { clone, findProtoOrganization, usePrototypeStore } from '~/prototype/store'
import type { PageBloc } from '~/types/pages'

// RG-13 : adresse rattachée à l’organisation, mais page à part entière, hors des onglets de l’organisation
definePageMeta({
  path: '/organizations/:oid/pages/:slug',
})

const route = useRoute()
const router = useRouter()
const { t } = useTranslation()
const { formatDate } = useFormatDate()
const store = usePrototypeStore()

const organization = computed(() => findProtoOrganization(route.params.oid as string))
const isMember = computed(() => store.isMemberOf(route.params.oid as string))

// Visiteurs : version publiée seulement (RG-3, RG-4). Membres : brouillons compris.
const page = computed(() => {
  const slug = route.params.slug as string
  return store.listPages(route.params.oid as string, { includeDrafts: isMember.value }).find(p => p.slug === slug) ?? null
})
// Membres : dernière version enregistrée (le brouillon de version s’il existe), comme l’aperçu de la présentation
const content = computed(() => {
  if (!page.value) return { name: '', slug: '', headline: '', blocs: [] }
  return isMember.value ? store.pageContent(page.value) : { name: page.value.name, slug: page.value.slug, headline: page.value.headline, blocs: page.value.blocs }
})
const settingsUrl = computed(() => page.value ? `/prototype/organizations/${page.value.organization.id}/pages/${page.value.id}` : '')

// Même bascule que la présentation d’organisation : `?edit=true`
const isEditing = computed(() => route.query.edit === 'true')
const mode = computed({
  get: () => (isEditing.value ? 'edit' : 'preview'),
  set: (value: string) => {
    router.push({ query: { ...route.query, edit: value === 'edit' ? 'true' : undefined } })
  },
})

// L’interrupteur reflète l’état de publication à chaque ouverture de l’édition, comme la présentation
const wantPublished = ref(false)
const publishError = ref<string | null>(null)
watch(isEditing, (editing) => {
  if (editing) {
    wantPublished.value = false
    publishError.value = null
  }
}, { immediate: true })

// Change à chaque abandon des modifications, pour repartir d’une copie fraîche dans l’éditeur de blocs
const version = ref(0)

async function onSave(blocs: Array<PageBloc>) {
  const current = page.value
  if (!current) return
  const value = { ...store.pageContent(current), blocs: clone(blocs) }
  if (wantPublished.value) {
    // RG-10 : titre, URL et description obligatoires pour publier ; ils se règlent dans les paramètres
    const errors = checkPage(value, { forPublish: true }, { t, isSlugTaken: slug => store.isPageSlugTaken(current.organization.id, slug, current.id) })
    if (Object.keys(errors).length) {
      publishError.value = t('La page ne peut pas être publiée : {errors} Vos blocs sont conservés ; complétez les paramètres de la page, puis publiez-la.', { errors: Object.values(errors).join(' ') })
      window.scrollTo({ top: 0, behavior: 'smooth' })
      // Les blocs restent en édition
      throw new Error('invalid')
    }
    const wasPublished = !!current.published
    store.publishPage(current.id, cleanPage(value))
    toast.success(wasPublished ? t('Modifications publiées : elles remplacent la version en ligne.') : t('Page publiée.'))
  }
  else {
    // RG-4 : une page publiée garde sa version en ligne, les modifications vont dans son brouillon de version
    store.savePage(current.id, value)
    toast.success(current.published
      ? t('Modifications enregistrées. La version en ligne reste inchangée jusqu’à leur publication.')
      : t('Brouillon enregistré.'))
  }
  publishError.value = null
}

// P5.2 : abandon du brouillon de version, la version en ligne reste intacte
function discard() {
  if (!page.value) return
  store.discardPageDraft(page.value.id)
  version.value++
  toast.info(t('Modifications abandonnées : la version en ligne est inchangée.'))
}

useSeoMeta({
  title: computed(() => page.value && organization.value ? `${content.value.name} - ${organization.value.name}` : undefined),
  description: computed(() => content.value.headline),
  robots: 'noindex',
})
</script>
