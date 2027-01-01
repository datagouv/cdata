<template>
  <BannerAction
    v-if="report"
    type="warning"
  >
    <template #title>
      {{ $t('Signalé : {reason}', { reason: getReportReasonLabel(report, reasons) }) }}
    </template>
    <!-- One idea per paragraph: the report (its message, when and by whom), then the
         other reports, then the DOI lock or the other actions -->
    <p>
      <template v-if="report.message">
        {{ report.message }}{{ ' ' }}
      </template>
      <TranslationT
        keypath="Signalé {date} par {author}"
        tag="span"
        class="inline-flex flex-wrap items-center gap-1"
      >
        <template #date>
          <FormattedDate
            :date="report.reported_at"
            format="relative"
          />
        </template>
        <template #author>
          <ReportAuthor
            :report
            :size="14"
          />
        </template>
      </TranslationT>
    </p>
    <p v-if="reports!.total > 1">
      <!-- The total, not the others: the moderation lists the pending reports, this one included -->
      <CdataLink :to="`/admin/site/moderation?subject=${subject.value.id}`">
        {{ $t('Voir les {n} signalements en attente', { n: reports!.total }) }}
      </CdataLink>
    </p>
    <p v-if="withObjectActions && isLockedByDoi(subject.value)">
      {{ $t('Porteur d\'un DOI : ce jeu de données ne peut être ni caché ni supprimé, seulement archivé.') }}
    </p>
    <!-- One action per banner: dismissing the report is the action, hiding or deleting
         the object are links in the text -->
    <!-- A div, not a paragraph: the delete modal holds paragraphs of its own. Same spacing
         as between paragraphs. -->
    <div
      v-if="withObjectActions && (canHide || canDelete)"
      class="mt-2 flex flex-wrap gap-x-2"
    >
      <span>{{ $t('Autres actions') }}&nbsp;:</span>
      <button
        v-if="canHide"
        type="button"
        class="banner-link"
        :disabled="hiding"
        @click="hide"
      >
        {{ $t('Cacher l\'objet') }}
      </button>
      <span
        v-if="canHide && canDelete"
        aria-hidden="true"
      >·</span>
      <AdminDeleteModal
        v-if="canDelete"
        :title="$t('Êtes-vous sûr de vouloir supprimer cet objet ?')"
        :delete-url="getDeleteUrl(reportSubject)"
        :deletable-object="subject.value"
        :object-type="getObjectType(subject.class)"
        :object-title="getReportSubjectTitle(subject.value)"
        @deleted="emit('deleted')"
      >
        <template #button="{ attrs, listeners }">
          <button
            v-bind="attrs"
            type="button"
            class="banner-link"
            v-on="listeners"
          >
            {{ $t('Supprimer l\'objet') }}
          </button>
        </template>
        <p class="fr-text--bold">
          {{ $t("Cette action est définitive.") }}
        </p>
      </AdminDeleteModal>
    </div>
    <template #button>
      <BrandedButton
        :loading="dismissing"
        @click="dismiss(report)"
      >
        {{ $t('Rejeter le signalement') }}
      </BrandedButton>
    </template>
  </BannerAction>
</template>

<script setup lang="ts">
import { BannerAction, BrandedButton, FormattedDate, toast, TranslationT } from '@datagouv/components-next'
import type { Report, ReportReason, ReportSubject } from '@datagouv/components-next'
import { dismissReport, switchSubjectToPrivate } from '~/api/reports'
import AdminDeleteModal from '~/components/Admin/AdminDeleteModal.vue'
import CdataLink from '~/components/CdataLink.vue'
import ReportAuthor from '~/components/Spam/ReportAuthor.vue'
import type { PaginatedArray } from '~/types/types'
import { isMeAdmin } from '~/utils/auth'
import { getDeleteUrl, getObjectType, getReportReasonLabel, getReportSubjectTitle, getSwitchToPrivateMethodAndUrl, isHideBlocked, isLockedByDoi } from '~/utils/reports'
import type { ReportedObjectWithClass } from '~/utils/reports'

const props = defineProps<{
  subject: ReportedObjectWithClass
  // Hide and delete, for the pages that do not already offer them next to the banner
  withObjectActions?: boolean
}>()

const emit = defineEmits<{
  // The page owns the object: it reloads it once hidden
  refresh: []
  // Apart from the hiding: a deleted object may be gone for good, with nothing left to reload
  deleted: []
}>()

const { t } = useTranslation()

// The reports API is restricted to sysadmins, other visitors would get a 403
const isAdmin = isMeAdmin()

// Only the latest report is shown here, the others are listed in the moderation dashboard
const { data: reports, refresh } = await useAPI<PaginatedArray<Report>>('/api/1/reports/', {
  query: { subject: props.subject.value.id, handled: false, sort: '-reported_at', page_size: 1 },
  // Not lazy: shown above the page, a banner arriving once the page is rendered would push it down
  immediate: isAdmin,
})
const { data: reasons } = await useAPI<Array<ReportReason>>('/api/1/reports/reasons/', {
  immediate: isAdmin,
})

// The page reloads its object after acting on it, with the banner's actions or with its own (the
// deletion of the admin pages): deleting the object handles its reports, so the banner must follow
watch(() => props.subject.value, () => {
  if (isAdmin) refresh()
})

const report = computed(() => reports.value?.data[0] ?? null)
const reportSubject = computed<ReportSubject>(() => ({ class: props.subject.class, id: props.subject.value.id }))

const canHide = computed(() => !!getSwitchToPrivateMethodAndUrl(reportSubject.value) && !isHideBlocked(props.subject.value))
const canDelete = computed(() => !isLockedByDoi(props.subject.value))

const dismissing = ref(false)

async function dismiss(report: Report) {
  dismissing.value = true
  try {
    await dismissReport(report)
    await refresh()
    // Another pending report may take its place: the banner alone would not show the change
    toast.success(t('Signalement rejeté.'))
  }
  catch {
    toast.error(t('Impossible de rejeter le signalement.'))
  }
  finally {
    dismissing.value = false
  }
}

const hiding = ref(false)

async function hide() {
  hiding.value = true
  try {
    await switchSubjectToPrivate(reportSubject.value)
    emit('refresh')
  }
  catch {
    toast.error(t('Impossible de cacher l\'objet.'))
  }
  finally {
    hiding.value = false
  }
}
</script>
