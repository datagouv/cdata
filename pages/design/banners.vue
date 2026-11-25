<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem to="/design">
        {{ $t('Système de design') }}
      </BreadcrumbItem>
      <BreadcrumbItem to="/design/banners">
        Bannières
      </BreadcrumbItem>
    </Breadcrumb>

    <h1 class="mb-3">
      Bannières
    </h1>

    <div class="mt-8 space-y-12 pb-32">
      <section data-testid="simple-banner-types">
        <h2 class="!mb-3">
          SimpleBanner : les sept types
        </h2>
        <div class="space-y-4">
          <SimpleBanner
            v-for="type in simpleTypes"
            :key="type"
            :type
          >
            {{ type }} : Ce jeu de données a été publié à l'initiative et sous la responsabilité de son auteur.
          </SimpleBanner>
        </div>
      </section>

      <section data-testid="simple-banner-long">
        <h2 class="!mb-3">
          SimpleBanner : message long avec lien
        </h2>
        <div class="space-y-4">
          <SimpleBanner type="warning">
            Merci de ne signaler qu’en cas d’inquiétude sérieuse : un signalement est examiné par l’équipe de modération, qui peut masquer le contenu en attendant sa décision. Tout signalement abusif peut entraîner la suspension du compte.
            <a href="#simple-banner-long">Voir nos modalités d'utilisation.</a>
          </SimpleBanner>
          <SimpleBanner type="danger">
            Une erreur est survenue lors de la génération des mots-clés : https://www.data.gouv.fr/api/1/datasets/un-identifiant-tres-long-sans-espace-qui-pourrait-deborder-de-la-banniere/ Veuillez réessayer ou signaler le problème.
          </SimpleBanner>
        </div>
      </section>

      <section data-testid="simple-banner-dataset-sidebar">
        <h2 class="!mb-3">
          SimpleBanner : colonne de la page jeu de données
        </h2>
        <p class="text-sm">
          Reprise du balisage de <code>pages/datasets/[did].vue</code> (portail externe, transport, écologie, qualité trompeuse, auteur).
        </p>
        <div class="max-w-sm space-y-4">
          <SimpleBanner
            type="warning"
            class="text-sm"
          >
            Ce jeu de données a été publié à l'initiative et sous la responsabilité de Camille Dupont.
          </SimpleBanner>
          <SimpleBanner
            type="primary-frame"
            class="text-sm"
          >
            La qualité des métadonnées peut être trompeuse car les métadonnées de la source originale peuvent avoir été perdues lors de leur récupération. Nous travaillons actuellement à améliorer la situation.
          </SimpleBanner>
          <SimpleBanner
            type="primary-frame"
            class="text-sm"
          >
            Ce jeu de données provient d'un portail externe.
            <CdataLink
              to="https://example.org"
              rel="ugc nofollow noopener"
              target="_blank"
              external
            >
              Voir la source originale.
            </CdataLink>
          </SimpleBanner>
          <SimpleBanner type="primary-frame">
            <TranslationT
              keypath="Consulter ce jeu de données sur {link} pour bénéficier d'informations supplémentaires : validations, visualisations, etc."
              tag="p"
              class="!m-0 text-sm"
            >
              <template #link>
                <CdataLink href="https://transport.data.gouv.fr">
                  {{ $t("le Point d'Accès National aux données de mobilités") }}
                </CdataLink>
              </template>
            </TranslationT>
          </SimpleBanner>
          <SimpleBanner type="primary-frame">
            <TranslationT
              keypath="Consulter ce jeu de données sur {link} pour bénéficier d'informations supplémentaires : métadonnées enrichies, visualisations, etc."
              tag="p"
              class="!m-0 text-sm"
            >
              <template #link>
                <!-- eslint-disable-next-line vue/singleline-html-element-content-newline -->
                <CdataLink href="https://ecologie.data.gouv.fr">ecologie.data.gouv.fr</CdataLink>
              </template>
            </TranslationT>
          </SimpleBanner>
        </div>
      </section>

      <section data-testid="simple-banner-structured">
        <h2 class="!mb-3">
          SimpleBanner : contenu structuré
        </h2>
        <p class="text-sm">
          Reprise du balisage des formulaires de publication (<code>DescribeDataset</code>, <code>Step4CompletePublication</code>) et de <code>DiscussionsList</code>.
        </p>
        <div class="space-y-4">
          <SimpleBanner
            type="primary"
            class="mb-4 flex items-center space-x-5"
          >
            <img
              src="/illustrations/edit.svg"
              loading="lazy"
              class="size-14 shrink-0"
              alt=""
            >
            <div class="w-full">
              <p class="font-bold mb-1">
                Qu’est-ce qu’un jeu de données ?
              </p>
              <p class="m-0 text-xs/5">
                Sur data.gouv.fr un jeu de données est un ensemble de fichiers.
              </p>
            </div>
          </SimpleBanner>
          <SimpleBanner type="primary">
            <div class="fr-grid-row">
              <div class="fr-col-auto fr-mr-3v">
                <img
                  src="/illustrations/success.svg"
                  loading="lazy"
                  alt=""
                >
              </div>
              <div class="fr-col">
                <p class="fr-m-0 fr-text--bold">
                  Votre jeu de données est maintenant créé !
                </p>
                <p class="fr-m-0 fr-text--xs">
                  Vous pouvez maintenant le publier ou le sauvegarder en brouillon.
                </p>
              </div>
            </div>
          </SimpleBanner>
          <SimpleBanner
            type="primary"
            class="flex justify-between items-center"
          >
            <p class="!mb-0">
              Vous consultez une discussion spécifique sur ce jeu de données.
            </p>
            <BrandedButton
              color="tertiary"
              keep-margins-even-without-borders
              :icon="RiCloseCircleLine"
              href="#simple-banner-structured"
            >
              Voir toutes les discussions
            </BrandedButton>
          </SimpleBanner>
        </div>
      </section>

      <section data-testid="banner-action-types">
        <h2 class="!mb-3">
          BannerAction : les trois types
        </h2>
        <div class="space-y-4">
          <BannerAction
            v-for="type in actionTypes"
            :key="type"
            :type
            title="Transférer ce jeu de données"
          >
            Attention, cette action ne peut pas être annulée.
            <template #button>
              <BrandedButton :icon="RiSendPlaneLine">
                Transférer
              </BrandedButton>
            </template>
          </BannerAction>
        </div>
        <h3 class="!mt-8 !mb-3">
          Colonne étroite
        </h3>
        <div class="max-w-sm space-y-4">
          <BannerAction
            type="danger"
            title="Supprimer le jeu de données"
          >
            Attention, cette action ne peut pas être annulée.
            <template #button>
              <BrandedButton :icon="RiDeleteBinLine">
                Supprimer
              </BrandedButton>
            </template>
          </BannerAction>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BannerAction, BrandedButton, SimpleBanner, TranslationT } from '@datagouv/components-next'
import { RiCloseCircleLine, RiDeleteBinLine, RiSendPlaneLine } from '@remixicon/vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'

const simpleTypes = ['primary', 'primary-frame', 'warning', 'success', 'danger', 'gray', 'pink'] as const
const actionTypes = ['primary', 'warning', 'danger'] as const
</script>
