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
    <p class="text-sm max-w-3xl">
      Exemples concrets repris des pages et composants de cdata : le balisage est copié tel quel, seules les données sont fictives.
      Sous chaque bannière, le fichier d’où elle vient.
    </p>
    <nav
      class="text-sm"
      aria-label="Sommaire"
    >
      <ul class="flex flex-wrap gap-x-4 gap-y-1 list-none p-0">
        <li
          v-for="item in summary"
          :key="item.id"
        >
          <a :href="`#${item.id}`">{{ item.label }}</a>
        </li>
      </ul>
    </nav>

    <div class="mt-8 space-y-16 pb-32">
      <!-- Aperçu -->
      <section
        id="apercu"
        data-testid="simple-banner-types"
      >
        <h2 class="!mb-3">
          Aperçu : les cinq types de SimpleBanner
        </h2>
        <p class="text-sm">
          Les tons de statut de <code>Badge</code>, avec les mêmes couleurs. Les anciens noms restent acceptés :
          <code>primary-frame</code> devient <code>primary</code>, <code>gray</code> et <code>pink</code> deviennent <code>neutral</code>.
        </p>
        <div class="space-y-4">
          <div
            v-for="type in simpleTypes"
            :key="type"
            class="flex items-start gap-4"
          >
            <Badge
              :tone="type"
              class="mt-4 w-20 justify-center"
            >
              {{ type }}
            </Badge>
            <SimpleBanner :type>
              Ce jeu de données a été publié à l'initiative et sous la responsabilité de son auteur.
              <a href="#apercu">En savoir plus</a>
            </SimpleBanner>
          </div>
        </div>
      </section>

      <!-- Liens -->
      <section
        id="liens"
        data-testid="banner-links"
      >
        <h2 class="!mb-1">
          Liens
        </h2>
        <p class="text-sm max-w-3xl">
          Inspirés des bannières de projet de Geist : le lien prend une nuance plus foncée du ton, une graisse medium et un soulignement plus clair, qui fonce au survol.
          Les boutons gardent leur propre style.
        </p>
        <div class="space-y-4">
          <SimpleBanner type="primary">
            Ce jeu de données provient d'un portail externe.
            <a
              href="https://example.org"
              rel="ugc nofollow noopener"
              target="_blank"
            >Voir la source originale.</a>
          </SimpleBanner>
          <SimpleBanner type="warning">
            Merci de ne signaler qu’en cas d’inquiétude sérieuse.
            <a href="#liens">Voir nos modalités d'utilisation.</a>
          </SimpleBanner>
          <SimpleBanner type="danger">
            La connexion a échoué.
            <a href="#liens">Réinitialiser votre mot de passe</a>
          </SimpleBanner>
          <BannerAction
            type="primary"
            title="Vous utilisez la nouvelle navigation dans les ressources"
          >
            Votre avis nous aide à l’améliorer : <a href="#liens">donner votre avis</a>.
            <template #button>
              <BrandedButton size="xs">
                Revenir sur l'ancienne navigation
              </BrandedButton>
            </template>
          </BannerAction>
        </div>
      </section>

      <!-- primary -->
      <section
        id="primary"
        data-testid="simple-banner-primary"
      >
        <h2 class="!mb-1">
          SimpleBanner · primary
        </h2>
        <p class="text-sm">
          Information (34 usages, dont les 4 anciens <code>primary-frame</code>) : aide contextuelle, droits insuffisants, bannières pédagogiques des parcours de publication.
        </p>
        <div class="space-y-6">
          <div>
            <SimpleBanner type="primary">
              Évolution des statistiques et indicateurs d'usage de data.gouv.fr mis à jour quotidiennement.
            </SimpleBanner>
            <p class="example-source">
              pages/dashboard.vue · texte simple
            </p>
          </div>
          <div>
            <SimpleBanner
              type="primary"
              class="mb-4"
            >
              Il est important d’associer tous les jeux de données utilisés, car cela permet de comprendre les croisements qui ont été nécessaires et d’améliorer la visibilité de votre réutilisation.
            </SimpleBanner>
            <p class="example-source">
              components/Dataservices/New/Step2AddDatasets.vue · texte simple (l’icône posée à la main est retirée)
            </p>
          </div>
          <div>
            <SimpleBanner
              type="primary"
              class="mb-5"
            >
              <TranslationT
                keypath="Votre question porte sur autre chose que {type} ? {link}"
                tag="span"
              >
                <template #type>
                  ce jeu de données
                </template>
                <template #link>
                  <a
                    target="_blank"
                    href="#primary"
                  >Visiter notre forum</a>
                </template>
              </TranslationT>
            </SimpleBanner>
            <p class="example-source">
              components/Discussions/DiscussionsList.vue · phrase traduite avec lien
            </p>
          </div>
          <div>
            <SimpleBanner
              type="primary"
              class="mb-4"
            >
              <p class="font-bold mb-1">
                Vous ne pouvez pas modifier ce jeu de données
              </p>
              <p class="m-0 text-xs/5">
                Demandez à un administrateur de Observatoire des territoires de vous donner accès à ce jeu de données.
              </p>
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/AdminUpdateDatasetPage.vue (et pages API, réutilisation) · titre en gras + précision
            </p>
          </div>
          <div>
            <SimpleBanner
              type="primary"
              class="flex justify-between items-center"
            >
              <p class="!mb-0">
                Vous consultez une resource spécifique.
              </p>
              <BrandedButton
                color="tertiary"
                keep-margins-even-without-borders
                :icon="RiCloseCircleLine"
                href="#primary"
              >
                Voir toutes les resources
              </BrandedButton>
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/LegacyResourceList.vue (et DiscussionsList) · texte + bouton : structure gardée, pas d’icône
            </p>
          </div>
          <div>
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
            <p class="example-source">
              components/Datasets/DescribeDataset.vue (et 10 autres étapes de publication) · bannière pédagogique avec illustration
            </p>
          </div>
          <div>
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
            <p class="example-source">
              components/Datasets/New/Step4CompletePublication.vue (et fins de parcours API, réutilisation, moissonneur) · confirmation de création
            </p>
          </div>
          <div>
            <SimpleBanner
              type="primary"
              class="mb-4 flex items-center space-x-5"
            >
              <AnimatedLoader class="size-14" />
              <div class="w-full">
                <p class="font-bold mb-1">
                  La prévisualisation de votre moissonneur est en cours.
                </p>
                <p class="m-0 text-xs/5">
                  Cela peut prendre quelques instants, merci de votre patience !
                </p>
              </div>
            </SimpleBanner>
            <p class="example-source">
              components/Harvesters/PreviewLoader.vue · chargement
            </p>
          </div>
        </div>
      </section>

      <!-- primary-frame -->
      <section
        id="primary-frame"
        data-testid="simple-banner-dataset-sidebar"
      >
        <h2 class="!mb-1">
          SimpleBanner · primary et neutral, anciens primary-frame
        </h2>
        <p class="text-sm">
          La colonne de la page jeu de données passe en <code>primary</code> ; les blocs repliables de la page API, qui ne sont pas des messages, passent en <code>neutral</code>.
        </p>
        <div class="grid gap-8 md:grid-cols-2">
          <div class="max-w-sm space-y-4">
            <SimpleBanner
              type="primary"
              class="text-sm"
            >
              La qualité des métadonnées peut être trompeuse car les métadonnées de la source originale peuvent avoir été perdues lors de leur récupération. Nous travaillons actuellement à améliorer la situation.
            </SimpleBanner>
            <SimpleBanner
              type="primary"
              class="text-sm"
            >
              Ce jeu de données provient d'un portail externe.
              <a
                href="https://example.org"
                rel="ugc nofollow noopener"
                target="_blank"
              >
                Voir la source originale.
              </a>
            </SimpleBanner>
            <SimpleBanner type="primary">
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
            <SimpleBanner type="primary">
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
            <p class="example-source">
              pages/datasets/[did].vue · colonne de droite : qualité trompeuse, portail externe, transport, écologie
            </p>
          </div>
          <div>
            <SimpleBanner type="neutral">
              <button
                type="button"
                class="min-h-[42px] w-full flex items-center justify-between"
                @click="openProperties = !openProperties"
              >
                <div class="text-datagouv-dark font-bold text-xl">
                  Données renvoyées
                </div>
                <RiArrowUpSLine
                  v-if="openProperties"
                  class="size-6 text-gray-title"
                />
                <RiArrowDownSLine
                  v-else
                  class="size-6 text-gray-title"
                />
              </button>
              <p
                v-if="openProperties"
                class="text-sm"
              >
                (Ici, la liste des propriétés renvoyées par l’API.)
              </p>
            </SimpleBanner>
            <p class="example-source">
              pages/dataservices/[did].vue · bloc repliable « Données renvoyées » / « Swagger »
            </p>
          </div>
        </div>
      </section>

      <!-- warning -->
      <section
        id="warning"
        data-testid="simple-banner-warning"
      >
        <h2 class="!mb-1">
          SimpleBanner · warning
        </h2>
        <p class="text-sm">
          Avertissement (34 usages) : recommandations des formulaires, responsabilité, signalement, données indisponibles.
        </p>
        <div class="space-y-6">
          <div class="max-w-xl">
            <SimpleBanner
              type="warning"
              class="mt-2"
            >
              Il est recommandé d'avoir une description d'au moins 200 caractères.
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/DescribeDataset.vue (et une vingtaine de champs de formulaire) · recommandation sous un champ
            </p>
          </div>
          <div class="max-w-sm">
            <SimpleBanner
              type="warning"
              class="text-sm"
            >
              Ce jeu de données a été publié à l'initiative et sous la responsabilité de Camille Dupont.
            </SimpleBanner>
            <p class="example-source">
              pages/datasets/[did].vue · auteur d’un jeu de données publié par un utilisateur
            </p>
          </div>
          <div>
            <SimpleBanner
              type="warning"
              class="mb-4"
            >
              Ces ressources sont publiées par la communauté et ne sont pas sous la responsabilité du producteur des données.
            </SimpleBanner>
            <p class="example-source">
              pages/datasets/[did]/community-resources.vue · ressources communautaires
            </p>
          </div>
          <div class="max-w-xl">
            <SimpleBanner
              type="warning"
              class="mb-5"
            >
              Merci de ne signaler qu’en cas d’inquiétude sérieuse.
              <CdataLink to="/pages/legal/cgu/">
                Voir nos modalités d'utilisation.
              </CdataLink>
            </SimpleBanner>
            <p class="example-source">
              components/Spam/ReportModal.vue · texte + CdataLink : structure gardée, pas d’icône
            </p>
          </div>
          <div class="max-w-xl">
            <SimpleBanner
              type="warning"
              class="mb-3"
            >
              <p class="mb-0 text-xs">
                Les séries de ce graphique n’ont pas toutes le même type ou le même filtre : le formulaire, qui applique un type et un filtre à toutes les séries, ne peut pas l’enregistrer sans les écraser.
              </p>
            </SimpleBanner>
            <SimpleBanner
              type="warning"
              role="alert"
              class="flex flex-wrap items-center gap-x-3 gap-y-2"
            >
              <p class="mb-0 flex-1 text-xs">
                Le titre et la description sont obligatoires pour enregistrer le graphique.
                À compléter : titre et description.
              </p>
              <BrandedButton
                size="xs"
                color="secondary"
              >
                Compléter
              </BrandedButton>
            </SimpleBanner>
            <p class="example-source">
              components/Charts/ChartConfigurator.vue · pied du formulaire de graphique
            </p>
          </div>
          <div>
            <SimpleBanner type="warning">
              Aucun schéma n'a été sélectionné. Veuillez retourner à l'étape précédente.
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/Structured/Step2Sheet.vue · étape bloquée
            </p>
          </div>
          <div class="max-w-xl">
            <SimpleBanner type="warning">
              <div class="font-bold mb-1">
                Copiez ce token maintenant, il ne sera plus affiché.
              </div>
              <div class="flex items-center gap-2">
                <code class="text-sm break-all">dgv_7c1e94a2b3f04d5e8a6b9c0d1e2f3a4b</code>
                <CopyButton
                  label="Copier le token"
                  copied-label="Token copié"
                  text="dgv_7c1e94a2b3f04d5e8a6b9c0d1e2f3a4b"
                />
              </div>
            </SimpleBanner>
            <p class="example-source">
              components/User/CreateApiTokenModal.vue · token à copier
            </p>
          </div>
          <div class="max-w-xl">
            <SimpleBanner
              class="p-4 mt-3 text-warning-dark"
              type="warning"
            >
              <div class="flex items-center gap-1">
                <RiAlertLine class="size-4" /> <span>Une organisation avec ce SIRET existe déjà sur data.gouv.fr</span>
              </div>
              <ul class="text-sm list-none p-0">
                <li>
                  <a
                    href="#warning"
                    class="link text-gray-plain"
                  >Observatoire des territoires</a>
                </li>
              </ul>
            </SimpleBanner>
            <p class="example-source">
              components/Organization/New/Step2DescribeOrganization.vue · titre + liste : structure et icône d’origine gardées
            </p>
          </div>
          <div>
            <SimpleBanner type="warning">
              <div class="fr-container">
                Pour des raisons techniques, la création de nouveaux contenus est actuellement désactivée.
              </div>
            </SimpleBanner>
            <p class="example-source">
              components/BannerReadOnly.vue · bannière du site en lecture seule
            </p>
          </div>
        </div>
      </section>

      <!-- success -->
      <section
        id="success"
        data-testid="simple-banner-success"
      >
        <h2 class="!mb-1">
          SimpleBanner · success
        </h2>
        <p class="text-sm">
          Réussite (3 usages) : confirmations d’envoi d’email.
        </p>
        <div class="max-w-xl space-y-6">
          <div>
            <SimpleBanner type="success">
              Un email vous a été envoyé afin de confirmer votre adresse email.
            </SimpleBanner>
            <p class="example-source">
              pages/register.vue (et resend-confirm-email.vue) · après inscription
            </p>
          </div>
          <div>
            <SimpleBanner type="success">
              Les instructions de réinitialisation de votre mot de passe ont été envoyées à camille.dupont@example.org.
            </SimpleBanner>
            <p class="example-source">
              pages/reset/index.vue · mot de passe oublié
            </p>
          </div>
        </div>
      </section>

      <!-- danger -->
      <section
        id="danger"
        data-testid="simple-banner-danger"
      >
        <h2 class="!mb-1">
          SimpleBanner · danger
        </h2>
        <p class="text-sm">
          Erreur (20 usages) : erreurs de connexion et de compte, échecs de génération, erreurs de chargement.
        </p>
        <div class="space-y-6">
          <div class="max-w-xl">
            <SimpleBanner type="danger">
              Adresse email ou mot de passe invalide.
            </SimpleBanner>
            <p class="example-source">
              pages/login.vue (et inscription, réinitialisation, double authentification, modales de compte) · message d’exemple
            </p>
          </div>
          <div class="max-w-xl">
            <SimpleBanner
              type="danger"
              class="mt-2"
            >
              Une erreur est survenue lors de la génération des mots-clés. Veuillez réessayer ou signaler le problème.
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/DescribeDataset.vue (et DescribeReuse, DescribeDataservice) · échec de l’assistant
            </p>
          </div>
          <div>
            <SimpleBanner type="danger">
              Le schéma sélectionné n'a pas pu être chargé. Réessayez, ou retournez à l'étape précédente pour en choisir un autre.
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/Structured/Step2Sheet.vue · chargement impossible
            </p>
          </div>
          <div>
            <SimpleBanner
              type="danger"
              class="mb-4"
            >
              <p class="font-bold mb-1">
                Des erreurs sont survenues
              </p>
              <ul>
                <li>La colonne « date » contient des valeurs qui ne sont pas des dates.</li>
                <li>La colonne « code_insee » est obligatoire.</li>
              </ul>
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/TabularEditor.client.vue (et Structured/Step2LoadData) · liste d’erreurs : structure gardée, pas d’icône
            </p>
          </div>
        </div>
      </section>

      <!-- gray et pink -->
      <section
        id="gray-pink"
        data-testid="simple-banner-gray-pink"
      >
        <h2 class="!mb-1">
          SimpleBanner · neutral
        </h2>
        <p class="text-sm">
          Sans valeur d’état, donc sans icône (5 usages) : anciens <code>gray</code> (page support, éditeur de tableau) et <code>pink</code> (accès restreint), blocs repliables de la page API.
        </p>
        <div class="space-y-6">
          <div class="max-w-2xl">
            <SimpleBanner
              type="neutral"
              class="p-8"
            >
              <h4 class="font-extrabold mb-3 text-lg">
                Explication
              </h4>
              <MarkdownViewer
                :content="supportAnswer"
                follow-links
              />
              <div class="mt-2 text-center">
                <BrandedButton href="#gray-pink">
                  Publier des données
                </BrandedButton>
              </div>
            </SimpleBanner>
            <p class="example-source">
              components/Support/Choices.vue · réponse de la page support
            </p>
          </div>
          <div>
            <SimpleBanner
              type="neutral"
              class="p-4 flex justify-between items-center"
            >
              <div class="space-y-3.5">
                <div>
                  <AccessTypeBadge
                    access-type="restricted"
                    size="xs"
                  />
                </div>
                <p class="font-bold text-xl">
                  Ces données ne sont accessibles que sur habilitation
                </p>
                <p class="text-sm">
                  Ces données contiennent des informations protégées par le secret statistique.
                </p>
                <p class="mb-0">
                  <AppLink
                    to="https://guides.data.gouv.fr"
                    external
                  >
                    En savoir plus
                  </AppLink>
                </p>
              </div>
              <div>
                <BrandedButton
                  color="secondary"
                  :icon="RiExternalLinkLine"
                  icon-right
                  href="https://example.org"
                  rel="ugc nofollow noopener"
                >
                  Faire une demande d'habilitation
                </BrandedButton>
              </div>
            </SimpleBanner>
            <p class="example-source">
              pages/datasets/[did].vue · jeu de données en accès restreint
            </p>
          </div>
        </div>
      </section>

      <!-- BannerAction -->
      <section
        id="banner-action"
        data-testid="banner-action-types"
      >
        <h2 class="!mb-1">
          BannerAction
        </h2>
        <p class="text-sm">
          Message avec une action (38 usages), surtout dans les pages d’administration : visibilité, archivage, restauration, suppression, transfert.
        </p>
        <div class="space-y-6">
          <div>
            <BannerAction
              class="mb-4"
              type="primary"
              title="Modifier la visibilité du jeu de données"
            >
              <TranslationT keypath="Ce jeu de données est actuellement {status}. N'importe qui sur Internet peut voir ce jeu de données.">
                <template #status>
                  <strong>public</strong>
                </template>
              </TranslationT>
              <template #button>
                <BrandedButton>
                  Passer en brouillon
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              components/Datasets/AdminUpdateDatasetPage.vue (et API, réutilisation) · primary
            </p>
          </div>
          <div>
            <BannerAction
              type="primary"
              class="mb-4"
              title="Transférer le jeu de données"
            >
              Attention, cette action ne peut pas être annulée.
              <template #button>
                <BrandedButton :icon="RiSendPlaneLine">
                  Transférer
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              components/TransferBanner.vue · primary
            </p>
          </div>
          <div>
            <BannerAction
              type="primary"
              class="mb-4"
            >
              <template #title>
                DOI du jeu de données :
                <a
                  href="#banner-action"
                  class="link"
                >10.5281/datagouv.12345</a>
              </template>
              Un jeu de données porteur d'un DOI ne peut plus être supprimé, seulement archivé.
            </BannerAction>
            <p class="example-source">
              components/Datasets/AdminUpdateDatasetPage.vue · titre en slot avec lien, sans bouton
            </p>
          </div>
          <div>
            <BannerAction
              type="primary"
              :title="newExplorer ? 'Vous utilisez la nouvelle navigation dans les ressources' : 'Vous utilisez l\'ancienne navigation dans les ressources'"
            >
              <template #button>
                <div class="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
                  <a
                    v-if="newExplorer"
                    href="#banner-action"
                    class="fr-link fr-reset-link shrink-0"
                  >Donner votre avis</a>
                  <BrandedButton
                    size="xs"
                    @click="newExplorer = !newExplorer"
                  >
                    {{ newExplorer ? "Revenir sur l'ancienne navigation" : "Utiliser la nouvelle navigation" }}
                  </BrandedButton>
                </div>
              </template>
            </BannerAction>
            <p class="example-source">
              pages/datasets/[did]/index.vue · titre seul, lien + bouton
            </p>
          </div>
          <div>
            <BannerAction
              type="warning"
              class="mb-4"
              title="Archiver le jeu de données"
            >
              Un jeu de données archivé n'est plus indexé mais reste accessible aux utilisateurs avec un lien direct.
              <template #button>
                <BrandedButton :icon="RiArchiveLine">
                  Archiver
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              components/Datasets/AdminUpdateDatasetPage.vue (et restauration, publication d’article, profil) · warning
            </p>
          </div>
          <div>
            <BannerAction
              type="warning"
              title="Toutes vos notifications sont désactivées"
            >
              Vous recevez seulement ce qui demande une action de votre part : invitations, transferts, moissonneurs à valider.
              <template #button>
                <BrandedButton
                  color="secondary"
                  size="xs"
                >
                  Réactiver
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              pages/admin/me/notifications.vue · warning, petit bouton secondaire
            </p>
          </div>
          <div class="max-w-xl">
            <BannerAction type="warning">
              <template #title>
                Signalé : Contenu indésirable
              </template>
              <div class="mb-1">
                Ce jeu de données contient des liens publicitaires.
              </div>
              <div>
                Signalé il y a 2 jours par <a href="#banner-action">Camille Martin</a>
              </div>
              <div class="mt-3 flex flex-wrap gap-2">
                <BrandedButton :icon="RiCheckLine">
                  Rejeter le signalement
                </BrandedButton>
              </div>
            </BannerAction>
            <p class="example-source">
              components/Spam/PendingReportsBanner.vue · boutons sous le texte, dans la colonne étroite des pages d’administration
            </p>
          </div>
          <div>
            <BannerAction
              type="danger"
              class="mb-4"
              title="Supprimer le jeu de données"
            >
              Attention, cette action ne peut pas être annulée.
              <template #button>
                <BrandedButton
                  color="danger"
                  :icon="RiDeleteBin6Line"
                >
                  Supprimer le jeu de données
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              components/Datasets/AdminUpdateDatasetPage.vue (et une dizaine d’autres suppressions) · danger
            </p>
          </div>
          <div class="max-w-sm">
            <BannerAction
              type="danger"
              title="Supprimer la ressource"
            >
              Attention, cette action ne peut pas être annulée.
              <template #button>
                <BrandedButton
                  color="danger"
                  size="xs"
                  :icon="RiDeleteBin6Line"
                >
                  Supprimer
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              components/Datasets/FileEditModal.vue · colonne étroite : le bouton passe sous le texte
            </p>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AccessTypeBadge, AnimatedLoader, AppLink, Badge, BannerAction, BrandedButton, CopyButton, MarkdownViewer, SimpleBanner, TranslationT } from '@datagouv/components-next'
import { RiAlertLine, RiArchiveLine, RiArrowDownSLine, RiArrowUpSLine, RiCheckLine, RiCloseCircleLine, RiDeleteBin6Line, RiExternalLinkLine, RiSendPlaneLine } from '@remixicon/vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'

const simpleTypes = ['neutral', 'primary', 'success', 'warning', 'danger'] as const

const summary = [
  { id: 'apercu', label: 'Aperçu' },
  { id: 'liens', label: 'Liens' },
  { id: 'primary', label: 'primary' },
  { id: 'primary-frame', label: 'Colonne jeu de données' },
  { id: 'warning', label: 'warning' },
  { id: 'success', label: 'success' },
  { id: 'danger', label: 'danger' },
  { id: 'gray-pink', label: 'neutral' },
  { id: 'banner-action', label: 'BannerAction' },
]

const supportAnswer = `Pour publier des données, créez d’abord un compte, puis rejoignez ou créez votre organisation.

Vous pourrez ensuite publier un jeu de données depuis votre espace d’administration.`

const openProperties = ref(false)
const newExplorer = ref(true)
</script>

<style scoped>
.example-source {
  margin: calc(var(--spacing) * 1.5) 0 0;
  color: var(--color-gray-medium);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
}
</style>
