<!-- PROTOTYPE pages-playlists : espace d’administration simulé, sans connexion.
     Même gabarit que pages/admin.vue, sans le middleware auth ; l’organisation gérée suit « Je suis membre de… » (RG-2). -->
<template>
  <div class="fr-grid-row bg-gray-100 flex-1">
    <div class="fr-col-12 fr-col-md-4 fr-col-lg-3 fr-col-xl-2">
      <nav
        class="fr-sidemenu !mx-0 !p-0 md:h-full"
        :aria-label="$t('Menu d’administration du prototype')"
      >
        <div class="fr-sidemenu__inner !bg-white !shadow-[1px_0_0_0_var(--border-default-grey)] md:h-full">
          <ClientOnly>
            <div class="px-3 py-4">
              <div class="fr-select-group mb-6 w-full">
                <label
                  class="fr-label text-sm font-bold"
                  for="proto-member-of"
                >
                  {{ $t('Je suis membre de…') }}
                </label>
                <select
                  id="proto-member-of"
                  class="fr-select text-sm"
                  :value="store.state.value.memberOf ?? ''"
                  @change="onMemberChange"
                >
                  <option value="">
                    {{ $t('Aucune organisation (visiteur)') }}
                  </option>
                  <option
                    v-for="organization in PROTO_ORGANIZATIONS"
                    :key="organization.id"
                    :value="organization.id"
                  >
                    {{ organization.name }}
                  </option>
                </select>
              </div>
              <p
                v-if="member"
                class="text-sm font-bold mb-2 px-1.5"
              >
                {{ member.name }}
              </p>
              <ul class="fr-sidemenu__list !mx-0">
                <AdminSidebarLink
                  v-if="member"
                  :icon="RiPlayList2Line"
                  :label="$t('Playlists')"
                  :to="`/prototype/organizations/${member.slug}/playlists`"
                />
                <AdminSidebarLink
                  :icon="RiFlaskLine"
                  :label="$t('Démonstration')"
                  to="/prototype"
                />
              </ul>
            </div>
          </ClientOnly>
        </div>
      </nav>
    </div>
    <div class="fr-col-12 fr-col-md-8 fr-col-lg-9 fr-col-xl-10 md:h-full !px-4 sm:!px-10 pt-4 pb-8 md:pb-16 lg:pb-64">
      <SimpleBanner
        type="primary"
        class="mb-4 text-sm"
      >
        {{ $t('Prototype : les playlists et les pages sont simulées dans votre navigateur. Rien n’est enregistré sur data.gouv.fr.') }}
      </SimpleBanner>
      <ClientOnly>
        <NuxtPage v-if="store.ready.value" />
      </ClientOnly>
    </div>
  </div>
</template>

<script setup lang="ts">
import { SimpleBanner } from '@datagouv/components-next'
import { RiFlaskLine, RiPlayList2Line } from '@remixicon/vue'
import AdminSidebarLink from '~/components/AdminSidebar/AdminSidebarLink/AdminSidebarLink.vue'
import { PROTO_ORGANIZATIONS, findProtoOrganization, usePrototypeStore } from '~/prototype/store'

definePageMeta({
  layout: 'fluid',
  matomoIgnore: true,
})

useSeoMeta({ title: 'Prototype pages et playlists', robots: 'noindex, nofollow' })

const store = usePrototypeStore()
const member = computed(() => store.state.value.memberOf ? findProtoOrganization(store.state.value.memberOf) : null)

function onMemberChange(event: Event) {
  const value = (event.target as HTMLSelectElement).value || null
  store.setMemberOf(value)
  const organization = value ? findProtoOrganization(value) : null
  navigateTo(organization ? `/prototype/organizations/${organization.slug}/playlists` : '/prototype')
}
</script>

<style>
html, body {
  height: 100%;
}
#app {
  display: flex;
  flex-direction: column;
  height: 100%;
}
</style>
