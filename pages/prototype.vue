<!-- PROTOTYPE pages-playlists : espace d’administration simulé, sans connexion.
     Même gabarit que pages/admin.vue, sans le middleware auth ; l’organisation gérée suit « Je suis membre de… » (RG-2). -->
<template>
  <div class="fr-grid-row bg-gray-100 flex-1">
    <div class="fr-col-12 fr-col-md-4 fr-col-lg-3 fr-col-xl-2">
      <nav
        class="fr-sidemenu !mx-0 !p-0 md:h-full"
        :aria-label="$t('Menu d’administration du prototype')"
      >
        <div class="fr-sidemenu__inner !py-2 !px-0 md:!p-0 !bg-white !shadow-[1px_0_0_0_var(--border-default-grey)] md:h-full">
          <ClientOnly>
            <!-- Le vrai menu d’administration (AdminSidebarMenu), pour l’organisation dont on est membre -->
            <AccordionGroup
              v-if="member && memberOrganization"
              class="fr-sidemenu__list"
              as="ul"
            >
              <AdminSidebarMenu :organization="memberOrganization as unknown as OrganizationReference" />
            </AccordionGroup>

            <!-- Réglages propres au prototype, hors du vrai menu -->
            <div class="m-3 p-3 bg-gray-lowest border border-dashed border-gray-default">
              <p class="text-xs font-bold uppercase text-gray-medium mb-2">
                {{ $t('Simulation') }}
              </p>
              <div class="fr-select-group mb-3 w-full">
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
              <ul class="fr-sidemenu__list !m-0">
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
import type { Organization, OrganizationReference } from '@datagouv/components-next'
import { RiFlaskLine } from '@remixicon/vue'
import AdminSidebarLink from '~/components/AdminSidebar/AdminSidebarLink/AdminSidebarLink.vue'
import AdminSidebarMenu from '~/components/AdminSidebar/AdminSidebarMenu/AdminSidebarMenu.vue'
import { PROTO_ORGANIZATIONS, findProtoOrganization, usePrototypeStore } from '~/prototype/store'

definePageMeta({
  layout: 'fluid',
  matomoIgnore: true,
})

useSeoMeta({ title: 'Prototype pages et playlists', robots: 'noindex, nofollow' })

const store = usePrototypeStore()
const member = computed(() => store.state.value.memberOf ? findProtoOrganization(store.state.value.memberOf) : null)

// Organisation réelle (logo, nom) lue sur l’API, pour le vrai menu d’administration
const { data: memberOrganization } = await useAPI<Organization>(computed(() => `/api/1/organizations/${member.value?.id ?? PROTO_ORGANIZATIONS[0]!.id}/`), { lazy: true, server: false })
const { organizations, setCurrentOrganization } = useCurrentOwned()
watchEffect(() => {
  if (!memberOrganization.value) return
  // Ouvre l’accordéon de l’organisation, comme dans /admin ; les routes du prototype acceptent aussi le slug.
  setCurrentOrganization(memberOrganization.value)
  organizations.value[memberOrganization.value.slug] = memberOrganization.value
})

function onMemberChange(event: Event) {
  const value = (event.target as HTMLSelectElement).value || null
  store.setMemberOf(value)
  const organization = value ? findProtoOrganization(value) : null
  navigateTo(organization ? `/prototype/organizations/${organization.id}/playlists` : '/prototype')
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
