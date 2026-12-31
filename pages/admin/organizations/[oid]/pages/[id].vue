<template>
  <div>
    <AdminBreadcrumb>
      <BreadcrumbItem :to="listUrl">
        {{ $t('Pages') }}
      </BreadcrumbItem>
      <BreadcrumbItem v-if="post">
        {{ post.name }}
      </BreadcrumbItem>
    </AdminBreadcrumb>

    <div v-if="post">
      <PendingReportsBanner
        class="mb-4"
        :subject="{ class: 'Post', value: post }"
      />
      <div class="flex flex-wrap items-center justify-between mb-3 gap-x-4 gap-y-2">
        <h1 class="flex-none w-full md:flex-1 font-extrabold text-2xl text-gray-title !mb-0">
          {{ post.name }}
        </h1>
        <div
          v-if="pagePath"
          class="flex flex-wrap gap-2"
        >
          <BrandedButton
            :href="pagePath"
            color="secondary"
            size="xs"
            :icon="RiEyeLine"
          >
            {{ $t('Voir la page') }}
          </BrandedButton>
          <BrandedButton
            v-if="post.permissions.edit"
            :href="`${pagePath}?edit=true`"
            size="xs"
            :icon="RiPencilLine"
          >
            {{ $t('Modifier le contenu') }}
          </BrandedButton>
        </div>
      </div>
      <div class="text-sm text-mentionGrey space-y-1.5 mb-5">
        <p class="space-x-1">
          <span>{{ $t('Statut') }}:</span>
          <Badge
            size="xs"
            :tone="post.published ? 'primary' : 'neutral'"
          >
            {{ post.published ? $t('Publiée') : $t('Brouillon') }}
          </Badge>
        </p>
        <p
          v-if="pagePath"
          class="break-all"
        >
          {{ $t('Adresse :') }} {{ pagePath }}
        </p>
      </div>

      <SimpleBanner
        v-if="!pagePath"
        type="neutral"
      >
        {{ $t('L’organisation de cette page est supprimée : la page ne peut plus être modifiée.') }}
      </SimpleBanner>
      <DescribeOrganizationPage
        v-else-if="post.permissions.edit && form"
        v-model="form"
        :submit-label="$t('Sauvegarder')"
        :published="!!post.published"
        :loading="loading || publishing || deleting"
        @submit="save"
      >
        <div class="mt-4 space-y-4">
          <BannerAction
            type="neutral"
            :title="post.published ? $t('Dépublier la page') : $t('Publier la page')"
          >
            <template v-if="post.published">
              {{ $t('Elle ne sera plus visible que des membres de l’organisation.') }}
            </template>
            <template v-else-if="hasChanges">
              {{ $t('Sauvegardez vos modifications avant de publier la page.') }}
            </template>
            <template v-else-if="post.headline">
              {{ $t('Elle sera visible par tous et listée sur la page de l’organisation.') }}
            </template>
            <template v-else>
              {{ $t('Sauvegardez une description pour la publier.') }}
            </template>
            <template #button>
              <ModalWithButton
                v-if="post.published"
                :title="$t('Êtes-vous sûr de vouloir dépublier cette page ?')"
                size="lg"
              >
                <template #button="{ attrs, listeners }">
                  <BrandedButton
                    v-bind="attrs"
                    v-on="listeners"
                  >
                    {{ $t('Dépublier') }}
                  </BrandedButton>
                </template>
                <p>
                  {{ $t('Elle ne sera plus visible que des membres de l’organisation.') }}
                </p>
                <template #footer="{ close }">
                  <div class="flex-1 flex justify-end">
                    <BrandedButton
                      :loading="publishing"
                      @click="togglePublication().then(close)"
                    >
                      {{ $t('Dépublier la page') }}
                    </BrandedButton>
                  </div>
                </template>
              </ModalWithButton>
              <BrandedButton
                v-else
                :loading="publishing"
                :disabled="!post.headline || hasChanges"
                @click="togglePublication"
              >
                {{ $t('Publier') }}
              </BrandedButton>
            </template>
          </BannerAction>
          <BannerAction
            v-if="post.permissions.delete"
            type="neutral"
            :title="$t('Supprimer la page')"
          >
            {{ $t('Cette action est définitive.') }}
            <template #button>
              <ModalWithButton
                :title="$t('Êtes-vous sûr de vouloir supprimer cette page ?')"
                size="lg"
              >
                <template #button="{ attrs, listeners }">
                  <BrandedButton
                    v-bind="attrs"
                    v-on="listeners"
                  >
                    {{ $t('Supprimer') }}
                  </BrandedButton>
                </template>
                <p class="fr-text--bold">
                  {{ $t('Cette action est définitive.') }}
                </p>
                <template #footer>
                  <div class="flex-1 flex justify-end">
                    <BrandedButton
                      :loading="deleting"
                      @click="deletePage"
                    >
                      {{ $t('Supprimer la page') }}
                    </BrandedButton>
                  </div>
                </template>
              </ModalWithButton>
            </template>
          </BannerAction>
        </div>
      </DescribeOrganizationPage>
      <SimpleBanner
        v-else
        type="neutral"
      >
        {{ $t('Vous ne pouvez pas modifier cette page.') }}
      </SimpleBanner>
    </div>
    <LoadingBlock
      v-else
      :status
      :data="null"
    />
  </div>
</template>

<script setup lang="ts">
import { Badge, BannerAction, BrandedButton, LoadingBlock, SimpleBanner, toast, type Organization } from '@datagouv/components-next'
import { RiEyeLine, RiPencilLine } from '@remixicon/vue'
import AdminBreadcrumb from '~/components/Breadcrumbs/AdminBreadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import DescribeOrganizationPage from '~/components/OrganizationPages/DescribeOrganizationPage.vue'
import PendingReportsBanner from '~/components/Spam/PendingReportsBanner.vue'
import type { OrganizationPageForm, Post } from '~/types/posts'

const props = defineProps<{
  organization: Organization
}>()

const { t } = useTranslation()
const { $api } = useNuxtApp()
const route = useRoute()
const absoluteUrlToRelative = useAbsoluteUrlToRelative()

const listUrl = computed(() => `/admin/organizations/${route.params.oid}/pages`)

const { data: post, status, refresh } = await useAPI<Post>(() => `/api/1/posts/${route.params.id}/`, { showErrorPage: true })
// The post is found by its id alone: it must not show in the space of another organization
if (post.value && post.value.organization?.id !== props.organization.id) {
  showError({ statusCode: 404, statusMessage: 'Page Not Found' })
}
// Empty for the page of a deleted organization, which has no address
const pagePath = computed(() => post.value?.page ? absoluteUrlToRelative(post.value.page) : '')

// Built from the server once, then again after a save only: publishing refreshes `post` too, and
// must not wipe what is being typed.
function toForm(page: Post): OrganizationPageForm {
  return { name: page.name, headline: page.headline, image: page.image }
}
const form = ref<OrganizationPageForm | null>(post.value ? toForm(post.value) : null)
const hasChanges = computed(() => !!form.value && !!post.value && (
  form.value.name !== post.value.name || form.value.headline !== post.value.headline || form.value.image !== post.value.image
))

const loading = ref(false)
async function save(values: OrganizationPageForm) {
  if (!post.value) return
  loading.value = true
  try {
    post.value = await $api<Post>(`/api/1/posts/${post.value.id}/`, {
      method: 'PUT',
      body: { name: values.name, headline: values.headline },
    })
    if (values.image && typeof values.image !== 'string') {
      try {
        await uploadPostImage(post.value.id, values.image)
      }
      catch {
        form.value = toForm(post.value)
        toast.warning(t('Page mise à jour sans la nouvelle couverture. Réessayez de l’ajouter.'))
        return
      }
      await refresh()
    }
    toast.success(t('Page mise à jour'))
    if (post.value) form.value = toForm(post.value)
  }
  finally {
    loading.value = false
  }
}

const publishing = ref(false)
async function togglePublication() {
  if (!post.value) return
  publishing.value = true
  try {
    post.value = await $api<Post>(`/api/1/posts/${post.value.id}/publish/`, { method: post.value.published ? 'DELETE' : 'POST' })
  }
  finally {
    publishing.value = false
  }
}

const deleting = ref(false)
async function deletePage() {
  if (!post.value) return
  deleting.value = true
  try {
    await $api(`/api/1/posts/${post.value.id}/`, { method: 'DELETE' })
    toast.success(t('Page supprimée'))
    await navigateTo(listUrl.value, { replace: true })
  }
  finally {
    deleting.value = false
  }
}
</script>
