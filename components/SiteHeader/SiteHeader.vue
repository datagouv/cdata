<template>
  <header
    role="banner"
    class="fr-header"
  >
    <!-- An announcement for the whole site: a bar, like the read-only notice -->
    <SimpleBanner
      v-if="config.public.banner"
      type="primary"
      variant="bar"
    >
      <span v-html="config.public.banner" />
    </SimpleBanner>
    <div class="fr-header__body">
      <div
        class="fr-container"
        :class="{ '!max-w-none': fluid }"
      >
        <div class="fr-header__body-row">
          <div class="fr-header__brand fr-enlarge-link">
            <div class="fr-header__brand-top">
              <div class="fr-header__logo">
                <p
                  v-if="appConfig.isFrenchGovernment"
                  class="fr-logo"
                >
                  République <br>Française
                </p>
                <p v-else>
                  Add Your logo
                </p>
              </div>
              <div class="lg:!hidden flex flex-row items-start justify-end p-1 -mr-1 mt-1 order-3 flex-1 self-stretch z-[1000] gap-3">
                <ModalWithButton
                  :title="$t('Recherche')"
                  :show-title="false"
                  size="fullscreen"
                >
                  <template #button="{ attrs, listeners }">
                    <button
                      class="flex-none w-10 h-10 text-new-primary inline-flex items-center justify-center"
                      :title="$t('Recherche')"
                      v-bind="attrs"
                      v-on="listeners"
                    >
                      <RiSearchLine class="size-6" />
                    </button>
                  </template>
                  <template #default="{ close }">
                    <div class="w-full fr-container fr-container-lg--fluid">
                      <div class="fr-header__search">
                        <MenuSearch @selected="close" />
                      </div>
                    </div>
                  </template>
                </ModalWithButton>
                <ModalWithButton
                  :title="$t('Menu')"
                  :show-title="false"
                  size="fullscreen"
                  class="fr-header-menu"
                >
                  <template #button="{ attrs, listeners }">
                    <button
                      class="flex-none w-10 h-10 text-new-primary border-solid border border-gray-300 inline-flex items-center justify-center"
                      :title="$t('Menu')"
                      v-bind="attrs"
                      v-on="listeners"
                    >
                      <RiMenuLine class="size-6" />
                    </button>
                  </template>
                  <template #default="{ close }">
                    <div>
                      <div class="fr-container fr-header__menu-links">
                        <ul
                          v-if="me"
                          class="list-none"
                        >
                          <li>
                            <BrandedButton
                              :href="me.page"
                              color="tertiary"
                              :icon="Avatar"
                              :icon-attrs="{
                                'src': getUserAvatar(me, 24),
                                'loading': 'lazy',
                                'alt': '',
                                'class': 'rounded-full',
                                'data-testid': 'user-avatar',
                              }"
                              @click="close"
                            >
                              {{ me.first_name }} {{ me.last_name }}
                            </BrandedButton>
                          </li>
                          <li>
                            <BrandedButton
                              href="/admin"
                              color="tertiary"
                              :icon="RiSettings3Line"
                              @click="close"
                            >
                              {{ $t("Administration") }}
                            </BrandedButton>
                          </li>
                          <li>
                            <BrandedButton
                              type="button"
                              :icon="RiLogoutBoxRLine"
                              color="tertiary"
                              @click="async () => { (await logout()); close() }"
                            >
                              {{ $t('Se déconnecter') }}
                            </BrandedButton>
                          </li>
                        </ul>
                        <ul
                          v-else
                          class="list-none"
                        >
                          <li>
                            <BrandedButton
                              :href="{ path: '/login', query: { next: nextAfterAuth } }"
                              color="tertiary"
                              size="lg"
                              :icon="RiLockLine"
                              class="w-full"
                              @click="close"
                            >
                              {{ $t("Se connecter") }}
                            </BrandedButton>
                          </li>
                          <li>
                            <BrandedButton
                              color="tertiary"
                              size="lg"
                              :href="{ path: '/register', query: { next: nextAfterAuth } }"
                              class="w-full"
                              :icon="RiAccountCircleLine"
                              @click="close"
                            >
                              {{ $t("S'enregistrer") }}
                            </BrandedButton>
                          </li>
                        </ul>
                      </div>
                      <nav
                        class="fr-container fr-nav border-t border-gray-default"
                        role="navigation"
                        :aria-label="$t('Menu principal')"
                      >
                        <ul class="fr-nav__list">
                          <li
                            v-for="link in menu"
                            :key="`${link.link}-${$route.path}`"
                            class="fr-nav__item"
                          >
                            <CdataLink
                              v-if="link.link"
                              class="fr-nav__link"
                              :to="link.link"
                              target="_self"
                              :external="link.external"
                              :aria-current="getAriaCurrent(link.link)"
                              @click="close"
                            >
                              {{ link.label }}
                            </CdataLink>
                            <ClientOnly v-else-if="link.items">
                              <Disclosure>
                                <DisclosureButton
                                  class="fr-nav__btn"
                                >
                                  {{ link.label }}
                                </DisclosureButton>
                                <DisclosurePanel
                                  class="fr-menu"
                                >
                                  <ul class="fr-menu__list">
                                    <li
                                      v-for="item in link.items"
                                      :key="item.label"
                                    >
                                      <DisclosureButton
                                        :as="CdataLink"
                                        class="fr-nav__link"
                                        :to="item.link"
                                        :external="true"
                                        @click="close"
                                      >
                                        {{ item.label }}
                                      </DisclosureButton>
                                    </li>
                                  </ul>
                                </DisclosurePanel>
                              </Disclosure>
                            </ClientOnly>
                          </li>
                          <li
                            class="fr-nav__item"
                          >
                            <ClientOnly v-if="!config.public.readOnlyMode">
                              <Disclosure>
                                <DisclosureButton
                                  class="fr-nav__btn justify-start after:!ml-auto"
                                >
                                  <RiAddLine class="size-4 mr-1" />
                                  <span>
                                    {{ $t('Publier sur') }}
                                    <LogoAsText />
                                  </span>
                                </DisclosureButton>
                                <DisclosurePanel
                                  class="fr-menu"
                                >
                                  <ul class="fr-menu__list">
                                    <li
                                      v-for="item in filteredPublishMenu"
                                      :key="item.link"
                                    >
                                      <CdataLink
                                        class="fr-nav__link"
                                        :to="item.link"
                                      >
                                        <span class="flex items-center space-x-1">
                                          <component
                                            :is="item.icon"
                                            class="inline size-4"
                                          />
                                          <span>{{ item.label }}</span>
                                        </span>
                                      </CdataLink>
                                    </li>
                                  </ul>
                                </DisclosurePanel>
                              </Disclosure>
                            </ClientOnly>
                          </li>
                        </ul>
                      </nav>
                    </div>
                  </template>
                </ModalWithButton>
              </div>
            </div>
            <div class="fr-header__service">
              <a
                href="/"
                :title="$t(`Retourner à l'accueil de data.gouv.fr`)"
              >
                <LogoImage class="mt-2 lg:mt-0 h-12" />
              </a>
            </div>
          </div>
          <div class="fr-header__tools">
            <div class="fr-header__tools-links">
              <ClientOnly v-if="me">
                <ul class="list-none flex">
                  <li class="flex gap-2 items-center">
                    <BrandedButton
                      :href="me.page"
                      color="tertiary"
                      :icon="Avatar"
                      :icon-attrs="{
                        'src': getUserAvatar(me, 24),
                        'loading': 'lazy',
                        'alt': '',
                        'class': 'rounded-full',
                        'data-testid': 'user-avatar',
                      }"
                    >
                      {{ me.first_name }} {{ me.last_name }}
                    </BrandedButton>
                    <Toggletip
                      v-if="pendingNotifications"
                      :button-props="{
                        class: `px-1 text-xs h-5 gap-1 font-bold rounded-sm ${pendingNotifications.total ? 'text-danger bg-danger-lightest' : 'text-primary'}`,
                        title: $t('Voir les notifications - {new} nouvelle | Voir les notifications - {new} nouvelles', { new: pendingNotifications.total }),
                      }"
                      no-margin
                      :styled-button="false"
                    >
                      <RiInbox2Line
                        class="size-3"
                        aria-hidden="true"
                      />
                      {{ pendingNotifications.total }}
                      <template #toggletip="{ close }">
                        <div class="flex justify-between border-b border-gray-default">
                          <h5 class="fr-text--sm fr-my-0 fr-p-2v flex-1">
                            {{ t("Notifications") }}
                          </h5>
                          <NuxtLink
                            to="/admin/me/notifications"
                            :title="t('Gérer mes notifications')"
                            class="bg-none border-l border-gray-default close-button flex items-center justify-center"
                            @click="close"
                          >
                            <RiSettings3Line
                              class="size-4"
                              aria-hidden="true"
                            />
                            <span class="sr-only">{{ t('Gérer mes notifications') }}</span>
                          </NuxtLink>
                          <button
                            type="button"
                            :title="t('Fermer')"
                            class="border-l border-gray-default close-button flex items-center justify-center"
                            @click="close"
                          >
                            <RiCloseLine class="size-5" />
                          </button>
                        </div>
                        <NotificationsList
                          v-if="notificationsCombinedList.length"
                          :notifications="notificationsCombinedList"
                        />
                        <template v-else>
                          <div class="py-5 px-16 flex flex-col items-center text-center">
                            <img
                              class="w-6"
                              src="/illustrations/coffee.svg"
                              alt=""
                            >
                            <p class="m-0 font-bold text-xs">
                              {{ $t(`Vous n'avez pas encore de notifications`) }}
                            </p>
                            <p class="m-0 text-xs">
                              {{ $t('Le système de notifications est actuellement en cours de refonte.') }}
                            </p>
                          </div>
                        </template>
                        <div
                          v-if="nextPage || notificationsToRead.length > 0"
                          class="px-2 py-2 space-y-2 border-t border-gray-default"
                        >
                          <BrandedButton
                            v-if="nextPage"
                            type="button"
                            color="primary"
                            size="xs"
                            :icon="RiAddLine"
                            :loading="isLoading"
                            class="w-full rounded-full"
                            @click="loadMoreNotifications"
                          >
                            {{ t('Charger plus de notifications') }}
                          </BrandedButton>
                          <BrandedButton
                            v-if="notificationsToRead.length > 0"
                            type="button"
                            color="secondary"
                            size="xs"
                            :icon="RiCheckLine"
                            :loading="loading"
                            class="w-full rounded-full"
                            @click="() => markWithoutActionAsRead(notificationsCombinedList)"
                          >
                            {{ t('Marquer comme lues') }}
                          </BrandedButton>
                        </div>
                      </template>
                    </Toggletip>
                  </li>
                  <li>
                    <BrandedButton
                      href="/admin"
                      color="tertiary"
                      :icon="RiSettings3Line"
                    >
                      {{ $t("Administration") }}
                    </BrandedButton>
                  </li>
                  <li>
                    <BrandedButton
                      type="button"
                      color="tertiary"
                      :icon="RiLogoutBoxRLine"
                      flush="end"
                      @click="logout"
                    >
                      {{ $t('Se déconnecter') }}
                    </BrandedButton>
                  </li>
                </ul>
              </ClientOnly>
              <ul
                v-else
                class="list-none flex"
              >
                <li>
                  <BrandedButton
                    color="tertiary"
                    :href="{ path: '/login', query: { next: nextAfterAuth } }"
                    :icon="RiLockLine"
                  >
                    {{ $t("Se connecter") }}
                  </BrandedButton>
                </li>
                <li>
                  <BrandedButton
                    color="tertiary"
                    :href="{ path: '/register', query: { next: nextAfterAuth } }"
                    :icon="RiAccountCircleLine"
                    flush="end"
                  >
                    {{ $t("S'enregistrer") }}
                  </BrandedButton>
                </li>
              </ul>
            </div>
            <div
              class="fr-header__search"
            >
              <div class="!hidden lg:!block">
                <MenuSearch />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div
      class="fr-header__menu fr-hidden fr-unhidden-lg"
    >
      <div
        class="fr-container"
        :class="{ '!max-w-none !overflow-hidden': fluid }"
      >
        <nav
          class="fr-nav"
          role="navigation"
          :aria-label="$t('Menu principal')"
        >
          <ul class="fr-nav__list">
            <li
              v-for="link in menu"
              :key="`${link.link}-${$route.path}`"
              class="fr-nav__item"
            >
              <CdataLink
                v-if="link.link"
                class="fr-nav__link"
                :to="link.link"
                target="_self"
                :external="link.external"
                :aria-current="getAriaCurrent(link.link)"
              >
                {{ link.label }}
              </CdataLink>
              <ClientOnly v-else-if="link.items">
                <Menu>
                  <MenuButton
                    class="fr-nav__btn"
                  >
                    {{ link.label }}
                  </MenuButton>
                  <MenuItems
                    class="fr-menu"
                  >
                    <ul class="fr-menu__list">
                      <li
                        v-for="item in link.items"
                        :key="item.label"
                      >
                        <MenuItem>
                          <CdataLink
                            class="fr-nav__link"
                            :to="item.link"
                            :external="true"
                          >
                            {{ item.label }}
                          </CdataLink>
                        </MenuItem>
                      </li>
                    </ul>
                  </MenuItems>
                </Menu>
              </ClientOnly>
            </li>
            <li
              class="fr-nav__item ml-auto sm:!hidden xl:!flex"
            >
              <ClientOnly v-if="!config.public.readOnlyMode">
                <Popover>
                  <PopoverButton
                    class="fr-nav__btn !w-64 inline after:!align-middle"
                  >
                    <RiAddLine class="inline size-4 mr-1" />
                    <span>
                      {{ $t('Publier sur') }}
                      <LogoAsText />
                    </span>
                  </PopoverButton>
                  <PopoverPanel
                    v-slot="{ close }"
                    class="fr-menu"
                  >
                    <ul
                      class="fr-menu__list !w-64"
                    >
                      <li
                        v-for="item in filteredPublishMenu"
                        :key="item.link"
                      >
                        <CdataLink
                          class="fr-nav__link"
                          :to="item.link"
                          @click="close()"
                        >
                          <span class="flex items-center space-x-1">
                            <component
                              :is="item.icon"
                              class="size-4 -mt-1"
                            />
                            <span>{{ item.label }}</span>
                          </span>
                        </CdataLink>
                      </li>
                    </ul>
                  </PopoverPanel>
                </Popover>
              </ClientOnly>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import type { FunctionalComponent } from 'vue'
import { BrandedButton, SimpleBanner, Toggletip, useGetUserAvatar, toast } from '@datagouv/components-next'
import { RiAccountCircleLine, RiAddLine, RiCheckLine, RiDatabase2Line, RiInbox2Line, RiLockLine, RiMenuLine, RiSearchLine, RiTerminalLine, RiLineChartLine, RiServerLine, RiArticleLine, RiBarChartBoxLine, RiSettings3Line, RiLogoutBoxRLine, RiBuilding2Line, RiCloseLine } from '@remixicon/vue'
import { Disclosure, DisclosureButton, DisclosurePanel, Menu, MenuButton, MenuItem, MenuItems, Popover, PopoverButton, PopoverPanel } from '@headlessui/vue'
import CdataLink from '../CdataLink.vue'
import LogoAsText from '../LogoAsText.vue'
import LogoImage from '../LogoImage.vue'
import { useMarkAsRead } from '~/composables/useMarkAsRead'
import { useNotifications } from '~/composables/useNotifications.client'
import { useLogout, useMaybeMe } from '~/utils/auth'

// BrandedButton takes its icon as a component: the avatar is a plain image wrapped in one.
const Avatar: FunctionalComponent = (_props, { attrs }) => h('img', attrs)

defineProps<{
  fluid?: boolean
}>()

const getUserAvatar = useGetUserAvatar()
const { t } = useTranslation()
const config = useRuntimeConfig()
const appConfig = useAppConfig()
const me = useMaybeMe()
const router = useRouter()
const route = useRoute()
const { isLoading } = useLoadingIndicator()
const { refreshNotifications, loadMoreNotifications, pendingNotifications, nextPage, notificationsCombinedList, notificationsToRead } = useNotifications()
const { markWithoutActionAsRead, loading } = useMarkAsRead()

// On an auth page, `next` must keep pointing at the original destination instead of the
// current page: a self-referencing `next` makes the login and register links generate a
// new URL on every hop (/login?next=/register?next=/login?next=…), an infinite URL space
// that crawlers walk endlessly, each hop being a full SSR render.
const nextAfterAuth = computed(() => {
  if (!isUnloggedSecurityRoute(route.path)) return route.fullPath

  const next = Array.isArray(route.query.next) ? route.query.next[0] : route.query.next
  return next || undefined
})

const menu = [
  { label: t('Données'), link: '/datasets' },
  { label: t('API'), link: '/dataservices' },
  { label: t('Réutilisations'), link: '/reuses' },
  { label: t('Organisations'), link: '/organizations' },
  { label: t('Démarrer sur {site}', { site: config.public.title }), items: [
    { label: t(`Qu'est-ce que {site} ?`, { site: config.public.title }), link: config.public.homepageAboutUs },
    { label: t('Comment publier des données ?'), link: config.public.homepagePublishDatasetOnboarding },
    { label: t('Comment utiliser des données ?'), link: config.public.homepagePublishReuseOnboarding },
    { label: t('Les guides {site}', { site: config.public.title }), link: config.public.guidesUrl, external: true },
    { label: t('Nos produits'), link: '/products' },
  ], external: true },
  { label: t('Nouveautés'), link: '/posts' },
  { label: t('Nous écrire'), link: '/support' },
]

const publishMenu = [
  { label: t('Un jeu de données'), icon: RiDatabase2Line, link: '/admin/datasets/new' },
  { label: t('Une API'), icon: RiTerminalLine, link: '/admin/dataservices/new' },
  { label: t('Une réutilisation'), icon: RiLineChartLine, link: '/admin/reuses/new' },
  { label: t('Un moissonneur'), icon: RiServerLine, link: '/admin/harvesters/new' },
  { label: t('Une organisation'), icon: RiBuilding2Line, link: '/admin/organizations/new' },
  { label: t('Un article'), icon: RiArticleLine, link: '/admin/posts/new', show: () => isAdmin(me.value) },
  { label: t('Un graphique'), icon: RiBarChartBoxLine, link: '/admin/beta/chart', show: () => isAdmin(me.value) },
]

const filteredPublishMenu = computed(() => publishMenu.filter(item => item.show?.() ?? true))

function getAriaCurrent(link: string) {
  if (route.path === link) {
    return 'page'
  }
  const routesInPath = router.getRoutes().map(({ path }) => path).filter(path => route.path.startsWith(path))
  return routesInPath.includes(link)
}

const doLogout = useLogout()
const logout = async () => {
  doLogout()
  toast.success(t('Vous avez été déconnecté.'))
}

onMounted(() => {
  // TODO: remove this logic when we don't rely on udata flash messages
  // following https://github.com/opendatateam/udata/pull/3348
  const FLASH_MESSAGES: Record<string, { type: 'success' | 'error' | 'info', text: string }> = {
    logout: { type: 'success', text: t('Vous êtes maintenant déconnecté.') },
    connected: { type: 'success', text: t('Vous êtes maintenant connecté.') },
    change_email: { type: 'success', text: t('Merci. Les instructions de confirmation pour changer votre adresse email ont été envoyées à l\'adresse mail cible.') },
    post_confirm: { type: 'success', text: t('Votre adresse email est maintenant confirmée. Vous êtes maintenant connecté.') },
    change_email_confirmed: { type: 'success', text: t('Votre nouvelle adresse email est maintenant confirmée.') },
    change_email_expired: { type: 'error', text: t('Le lien de vérification de votre adresse email a expiré, refaites la demande depuis votre profil.') },
    change_email_invalid: { type: 'error', text: t('Le code de vérification de votre adresse email est incorrect.') },
    change_email_already_taken: { type: 'error', text: t('Cette adresse email est déjà utilisée par un autre compte. Votre adresse email n\'a pas été modifiée.') },
    proconnect_reauth_success: { type: 'success', text: t('Compte confirmé.') },
    proconnect_reauth_failed: { type: 'error', text: t('La confirmation de votre identité avec ProConnect a échoué. Veuillez réessayer.') },
    proconnect_reauth_unavailable: { type: 'error', text: t('Votre session n’a pas été ouverte avec ProConnect : confirmez votre identité avec votre mot de passe.') },
    proconnect_reauth_identity_mismatch: { type: 'error', text: t('Vous vous êtes identifié sur ProConnect avec une autre adresse email que celle de ce compte ({email}).', { email: me.value?.email ?? '' }) },
    proconnect_identity_mismatch: { type: 'error', text: t('Ce compte est protégé par la double authentification d\'une autre identité ProConnect : connectez-vous avec celle-ci, ou contactez-nous si vous en avez changé.') },
    proconnect_second_factor_required: { type: 'error', text: t('Ce compte est protégé par la double authentification de ProConnect : connectez-vous avec votre clé ou votre application d\'authentification. Un code reçu par email ne suffit pas.') },
    proconnect_other_account: { type: 'error', text: t('Votre identité ProConnect correspond à une autre adresse email que celle de ce compte : configurez une application d\'authentification sur cette page.') },
    proconnect_failed: { type: 'error', text: t('La connexion avec ProConnect n’a pas abouti : réessayez, ou configurez une application d’authentification sur cette page.') },
    proconnect_second_factor_missing: { type: 'error', text: t('ProConnect ne nous a pas transmis de double authentification : connectez-vous à ProConnect avec une clé ou une application d\'authentification, ou configurez une application d\'authentification sur cette page.') },
    proconnect_only_available: { type: 'info', text: t('Vous êtes maintenant connecté. Pour mieux protéger votre compte, vous pouvez vous connecter uniquement avec ProConnect depuis votre profil.') },
  }

  if (route.query.flash) {
    let message = null as { type: 'success' | 'error' | 'info', text: string } | null
    if (route.query.flash === 'confirm_error') {
      if (route.query.info) {
        message = { type: 'info', text: route.query.info as string }
      }
      if (route.query.error) {
        message = { type: 'error', text: route.query.error as string }
      }
    }
    else {
      message = FLASH_MESSAGES[route.query.flash as string] || null
    }

    if (message) {
      toast[message.type](message.text)
    }

    // Consume the flash: strip it from the URL so it can't resurface on a later reload.
    router.replace({ query: { ...route.query, flash: undefined, info: undefined, error: undefined } })
  }
})

watch(me, () => {
  if (me.value) {
    refreshNotifications()
  }
}, { immediate: true })
</script>
