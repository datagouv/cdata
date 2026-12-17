<!-- PROTOTYPE pages-playlists : accueil de la démonstration (scénario, réinitialisation). -->
<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem>{{ $t('Prototype') }}</BreadcrumbItem>
    </Breadcrumb>
    <h1 class="font-extrabold text-2xl text-gray-title mb-2">
      {{ $t('Pages des organisations') }}
    </h1>
    <p class="text-sm mb-6 max-w-3xl">
      {{ $t('Les jeux de données, API, réutilisations et organisations sont les vrais objets de data.gouv.fr. Les pages et leurs brouillons sont simulés dans ce navigateur.') }}
    </p>

    <section class="mb-8">
      <h2 class="text-sm font-bold uppercase mb-3">
        {{ $t('Scénario') }}
      </h2>
      <ul class="text-sm space-y-2">
        <li>
          <NuxtLink to="/organizations/grand-poitiers-open-data/pages/elections-municipales-sur-notre-territoire-k4m9x2">
            {{ $t('Page « Les élections municipales sur notre territoire » de Grand Poitiers') }}
          </NuxtLink>
          <span class="text-gray-medium"> · P2.5</span>
        </li>
        <li>
          <NuxtLink to="/organizations/grand-poitiers-open-data/pages">
            {{ $t('Onglet « Pages » de la page d’organisation') }}
          </NuxtLink>
          <span class="text-gray-medium"> · P3.1</span>
        </li>
        <li>
          <NuxtLink to="/prototype/organizations/54da1f52c751df59f7467389/pages">
            {{ $t('Gérer les pages de Grand Poitiers') }}
          </NuxtLink>
          <span class="text-gray-medium"> · P2, P5 · {{ $t('choisir Grand Poitiers dans « Je suis membre de… »') }}</span>
        </li>
      </ul>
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
import { usePrototypeStore } from '~/prototype/store'

const { t } = useTranslation()
const store = usePrototypeStore()

function reset() {
  if (window.confirm(t('Revenir au scénario de départ ? Les pages créées ou modifiées pendant la démonstration seront perdues.'))) {
    store.reset()
  }
}
</script>
