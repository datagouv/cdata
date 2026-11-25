<!-- PROTOTYPE pages-playlists : accueil de la démonstration (scénario, disponibilités forcées pour P6, réinitialisation). -->
<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem>{{ $t('Prototype') }}</BreadcrumbItem>
    </Breadcrumb>
    <h1 class="font-extrabold text-2xl text-gray-title mb-2">
      {{ $t('Pages et playlists des organisations') }}
    </h1>
    <p class="text-sm mb-6 max-w-3xl">
      {{ $t('Les jeux de données, API, réutilisations et organisations sont les vrais objets de data.gouv.fr. Les playlists, les pages et leurs brouillons sont simulés dans ce navigateur.') }}
    </p>

    <section class="mb-8">
      <h2 class="text-sm font-bold uppercase mb-3">
        {{ $t('Scénario') }}
      </h2>
      <ul class="text-sm space-y-2">
        <li>
          <NuxtLink to="/organizations/ministere-de-linterieur/playlists/elections">
            {{ $t('Playlist « Élections » du ministère de l’Intérieur') }}
          </NuxtLink>
          <span class="text-gray-medium"> · P4</span>
        </li>
        <li>
          <NuxtLink to="/datasets/caracteristiques-du-corps-electoral/informations">
            {{ $t('Fiche Insee « Caractéristiques du corps électoral » et son lien « Présent dans… » (panneau « Informations »)') }}
          </NuxtLink>
          <span class="text-gray-medium"> · P4, RG-14</span>
        </li>
        <li>
          <NuxtLink to="/organizations/ministere-de-linterieur/playlists">
            {{ $t('Onglet « Pages et playlists » de la page d’organisation') }}
          </NuxtLink>
          <span class="text-gray-medium"> · P3</span>
        </li>
        <li>
          <NuxtLink to="/prototype/organizations/534fff91a3a7292c64a77f53/playlists">
            {{ $t('Gérer les playlists du ministère de l’Intérieur') }}
          </NuxtLink>
          <span class="text-gray-medium"> · P1, P5</span>
        </li>
        <li>
          <NuxtLink to="/organizations/grand-poitiers-open-data/pages/elections-municipales-sur-notre-territoire">
            {{ $t('Page « Les élections municipales sur notre territoire » de Grand Poitiers, avec la playlist de l’Intérieur') }}
          </NuxtLink>
          <span class="text-gray-medium"> · P2.5, RG-12</span>
        </li>
        <li>
          <NuxtLink to="/prototype/organizations/54da1f52c751df59f7467389/pages">
            {{ $t('Gérer les pages de Grand Poitiers') }}
          </NuxtLink>
          <span class="text-gray-medium"> · P2, P5 · {{ $t('choisir Grand Poitiers dans « Je suis membre de… »') }}</span>
        </li>
      </ul>
    </section>

    <section class="mb-8">
      <h2 class="text-sm font-bold uppercase mb-1">
        {{ $t('Disponibilité des éléments') }}
      </h2>
      <p class="text-sm text-gray-medium mb-3 max-w-3xl">
        {{ $t('Simule la suppression, le passage en privé ou l’archivage d’un objet réel, puis son retour (P6, RG-16, CL-1 à CL-3).') }}
      </p>
      <AdminTable>
        <thead>
          <tr>
            <AdminTableTh scope="col">
              {{ $t('Élément') }}
            </AdminTableTh>
            <AdminTableTh scope="col">
              {{ $t('Type') }}
            </AdminTableTh>
            <AdminTableTh scope="col">
              {{ $t('État simulé') }}
            </AdminTableTh>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="item in resolved"
            :key="item.element.id"
          >
            <td>
              <TextClamp
                :text="titleOf(item)"
                :auto-resize="true"
                :max-lines="1"
              />
            </td>
            <td class="text-sm">
              {{ CLASS_LABELS[item.element.element!.class] }}
            </td>
            <td>
              <label
                class="sr-only"
                :for="`availability-${item.element.id}`"
              >{{ $t('État simulé de {title}', { title: titleOf(item) }) }}</label>
              <select
                :id="`availability-${item.element.id}`"
                class="fr-select text-sm"
                :value="store.forcedAvailability(item.element.element!.class, item.element.element!.id) ?? ''"
                @change="(event) => setAvailability(item, (event.target as HTMLSelectElement).value)"
              >
                <option value="">
                  {{ $t('Comme sur data.gouv.fr') }}
                </option>
                <option value="deleted">
                  {{ $t('Supprimé') }}
                </option>
                <option value="private">
                  {{ $t('Privé') }}
                </option>
                <option value="archived">
                  {{ $t('Archivé') }}
                </option>
              </select>
            </td>
          </tr>
        </tbody>
      </AdminTable>
    </section>

    <section>
      <h2 class="text-sm font-bold uppercase mb-3">
        {{ $t('Réinitialiser') }}
      </h2>
      <BrandedButton
        color="secondary"
        size="xs"
        :icon="RiRefreshLine"
        @click="reset"
      >
        {{ $t('Revenir au scénario de départ') }}
      </BrandedButton>
    </section>
  </div>
</template>

<script setup lang="ts">
import { BrandedButton } from '@datagouv/components-next'
import { RiRefreshLine } from '@remixicon/vue'
import Breadcrumb from '~/components/Breadcrumb/Breadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import AdminTable from '~/components/AdminTable/Table/AdminTable.vue'
import AdminTableTh from '~/components/AdminTable/Table/AdminTableTh.vue'
import { useResolvedElements } from '~/prototype/elements'
import { usePrototypeStore } from '~/prototype/store'
import type { ForcedAvailability, PlaylistElement, PlaylistElementClass, ResolvedElement } from '~/prototype/types'

const { t } = useTranslation()
const store = usePrototypeStore()

const CLASS_LABELS: Record<PlaylistElementClass, string> = {
  Dataset: t('Jeu de données'),
  Dataservice: t('API'),
  Reuse: t('Réutilisation'),
}

// Tous les objets cités par les playlists du scénario, une seule fois chacun
const elements = computed(() => {
  const seen = new Set<string>()
  const list: Array<PlaylistElement> = []
  for (const playlist of store.state.value.playlists) {
    for (const element of playlist.elements) {
      if (!element.element) continue
      const key = `${element.element.class}:${element.element.id}`
      if (seen.has(key)) continue
      seen.add(key)
      list.push(element)
    }
  }
  return list
})
const resolved = useResolvedElements(elements)

function titleOf(item: ResolvedElement) {
  if (!item.resolved) return item.element.element!.id
  return item.resolved.object.title
}

function setAvailability(item: ResolvedElement, value: string) {
  const { class: cls, id } = item.element.element!
  store.setForcedAvailability(cls, id, (value || null) as ForcedAvailability | null)
}

function reset() {
  if (window.confirm(t('Revenir au scénario de départ ? Les playlists et pages créées pendant la démonstration seront perdues.'))) {
    store.reset()
  }
}
</script>
