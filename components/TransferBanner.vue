<template>
  <!-- Definitive: a consequence to take into account, so warning; the plane says it is a
       transfer -->
  <BannerAction
    type="warning"
    :icon="RiSendPlaneLine"
    :title="label"
  >
    {{ $t("Cette action est définitive.") }}

    <template #button>
      <ModalWithButton
        :title="label"
        size="lg"
        @open="fetchTransfer"
      >
        <template #button="{ attrs, listeners }">
          <BrandedButton
            v-bind="attrs"
            v-on="listeners"
          >
            {{ $t('Transférer') }}
          </BrandedButton>
        </template>
        <div
          v-if="!existingTransfers"
          class="flex items-center justify-center"
        >
          <AnimatedLoader class="size-20" />
        </div>
        <div
          v-else-if="existingTransfers.length"
          class="space-y-2"
        >
          <div
            v-for="existingTransfer in existingTransfers"
            :key="existingTransfer.id"
            class="space-x-1"
          >
            <TranslationT keypath="Transfert vers {recipient} déjà demandé le {date}">
              <template #recipient>
                {{ existingTransfer.recipient.class === 'Organization'
                  ? existingTransfer.recipient.name
                  : `${existingTransfer.recipient.first_name} ${existingTransfer.recipient.last_name}` }}
              </template>
              <template #date>
                <FormattedDate :date="existingTransfer.created" />
              </template>
            </TranslationT>
            <span v-if="existingTransfer.user">{{ $t('par {user}', { user: `${existingTransfer.user.first_name} ${existingTransfer.user.last_name}` }) }}</span>
          </div>
        </div>
        <div
          v-else
          class="space-y-4"
        >
          <LinkToSubject
            :type
            :subject
          />
          <p>
            <span class="font-bold">{{ $t("Cette action est définitive.") }}</span>
            <span>{{ $t("Vous n’aurez plus accès à la gestion de ce jeu de données.") }}</span>
          </p>
          <ProducerSelect
            v-model="to"
            :label="$t('Rechercher une organisation ou un utilisateur')"
            all
          />
          <InputGroup
            v-model="comment"
            type="textarea"
            :label="$t('Commentaire')"
          />
        </div>
        <template #footer="{ close }">
          <div
            v-if="existingTransfers && !existingTransfers.length"
            class="flex-1 flex justify-end"
          >
            <!-- TODO @SwitchToForm -->
            <BrandedButton
              color="primary"
              :loading
              :icon="RiSendPlaneLine"
              @click="requestTransfer(close)"
            >
              {{ label }}
            </BrandedButton>
          </div>
        </template>
      </ModalWithButton>
    </template>
  </BannerAction>
</template>

<script setup lang="ts">
import { AnimatedLoader, BannerAction, BrandedButton, FormattedDate, toast, TranslationT } from '@datagouv/components-next'
import type { Dataservice, DatasetV2, DatasetV2WithFullObject, Owned, Reuse } from '@datagouv/components-next'
import { RiSendPlaneLine } from '@remixicon/vue'
import type { TransferRequest } from '~/types/types'

const props = defineProps<{
  type: 'Dataservice' | 'Dataset' | 'Reuse'
  subject: DatasetV2 | DatasetV2WithFullObject | Dataservice | Reuse
  label: string
}>()

const { $api } = useNuxtApp()
const { t } = useTranslation()

const loading = ref(false)
const to = ref<Owned | null>(null)
const comment = ref('')
const existingTransfers = ref<Array<TransferRequest> | null>(null)

async function fetchTransfer() {
  if (existingTransfers.value) return

  try {
    existingTransfers.value = await $api<Array<TransferRequest>>('/api/1/transfer/', {
      query: {
        subject: props.subject.id,
        status: 'pending',
      },
    })
  }
  catch {
    existingTransfers.value = [] // Do not block the feature if fail
  }
}

async function requestTransfer(close: () => void) {
  loading.value = true
  try {
    if (!to.value) return
    let recipient
    if (to.value.organization) {
      recipient = { class: 'Organization', id: to.value.organization.id }
    }
    else {
      recipient = { class: 'User', id: to.value.owner.id }
    }

    const transfer = await $api<TransferRequest>('/api/1/transfer/', {
      method: 'POST',
      body: JSON.stringify({
        comment: comment.value,
        subject: {
          class: props.type,
          id: props.subject.id,
        },
        recipient,
      }),
    })

    existingTransfers.value = [transfer]

    close()
    toast.success(t('Transfert demandé. Une notification a été envoyé au destinataire.'))
  }
  finally {
    loading.value = false
  }
}
</script>
