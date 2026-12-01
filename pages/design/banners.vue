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
          Les tons de statut de <code>Badge</code>, avec les mêmes couleurs, et les mêmes pour <code>BannerAction</code>. Les anciens noms restent acceptés :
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

      <!-- Quand utiliser quoi -->
      <section
        id="usage"
        data-testid="banner-usage"
      >
        <h2 class="!mb-3">
          Quand utiliser quoi
        </h2>
        <div class="fr-table fr-table--no-caption max-w-4xl">
          <table>
            <thead>
              <tr>
                <th>Besoin</th>
                <th>Composant</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Un message dans le contenu, à côté du champ, de la carte ou de la section qu’il concerne</td>
                <td><code>SimpleBanner</code> ; <code>appearance="outline"</code> sous un champ de formulaire</td>
              </tr>
              <tr>
                <td>Un message suivi d’une seule action</td>
                <td><code>BannerAction</code></td>
              </tr>
              <tr>
                <td>Un message qui concerne tout le site ou tout un aperçu</td>
                <td><code>SimpleBanner variant="bar"</code>, avec son action dans le slot <code>#action</code></td>
              </tr>
              <tr>
                <td>Une confirmation passagère (« Enregistré »)</td>
                <td>un toast (<code>toast</code>)</td>
              </tr>
              <tr>
                <td>La confirmation d’une action destructive</td>
                <td>une modale</td>
              </tr>
            </tbody>
          </table>
        </div>
        <h3 class="!mt-6 !mb-2">
          Règles
        </h3>
        <ul class="text-sm max-w-3xl space-y-1">
          <li><strong>Le type selon le sens</strong> : <code>neutral</code> pour une information, <code>warning</code> pour une conséquence à prendre en compte, <code>danger</code> pour un problème à corriger, <code>success</code> pour une réussite. <code>primary</code> reste accepté pour les projets qui l’utilisent, mais l’information passe par <code>neutral</code>.</li>
          <li><strong>Un sujet, une bannière</strong> : trois bannières empilées signalent un problème d’organisation de la page, pas de rédaction.</li>
          <li><strong>Une seule action</strong> par bannière ; une action secondaire devient un lien dans le texte.</li>
          <li><strong>Pas de bouton de fermeture</strong> : la bannière disparaît quand la situation change.</li>
          <li><strong>Un libellé de un ou deux mots</strong> (<code>label</code>) qui nomme le sujet, ou un titre court (<code>title</code>).</li>
          <li><strong>Une phrase, à la voix active</strong>, qui dit la conséquence ; pas de formules de précaution (« Attention, », « Merci de »).</li>
          <li><strong>Toujours une icône et un bloc de texte</strong> : un contenu riche (liste, bouton, Markdown) va sous un <code>title</code> ; un panneau qui n’est pas un message prend <code>:icon="null"</code>.</li>
          <li><strong>Mêmes libellés d’une page à l’autre</strong> : article défini dans les titres (« Supprimer la réutilisation », « Restaurer l’API ») ; une action irréversible est « définitive », dans la bannière comme dans sa modale.</li>
          <li><strong>Pas de taille à choisir</strong> : la bannière s’adapte à la largeur de son conteneur, pas à celle de l’écran ; elle se resserre d’elle-même dans une colonne, une modale ou sur un téléphone. <code>size</code> n’a plus d’effet.</li>
          <li><strong>Marges</strong> : <code>mb-4</code> avant le contenu, <code>mt-2</code> sous un champ, <code>mt-4</code> entre deux bannières d’action, <code>my-4</code> entre deux blocs ; pas de marge négative ni de <code>w-full</code> (déjà dans le composant).</li>
          <li><strong>Erreur affichée après une action</strong> : <code>role="alert"</code> pour qu’elle soit annoncée.</li>
        </ul>
      </section>

      <!-- Options -->
      <section
        id="options"
        data-testid="banner-options"
      >
        <h2 class="!mb-3">
          Options
        </h2>
        <div class="space-y-6 max-w-3xl">
          <div>
            <SimpleBanner
              type="neutral"
              label="Lecture seule"
            >
              Demandez à un administrateur de Observatoire des territoires de vous donner accès à ce jeu de données.
            </SimpleBanner>
            <p class="example-source">
              label · un ou deux mots devant le texte (pages d’administration en lecture seule)
            </p>
          </div>
          <div class="space-y-2">
            <SimpleBanner
              type="neutral"
              :icon="RiLockLine"
            >
              Ces données ne sont accessibles que sur habilitation.
            </SimpleBanner>
            <SimpleBanner
              type="neutral"
              :icon="null"
            >
              Une bannière sans icône.
            </SimpleBanner>
            <p class="example-source">
              icon · remplace l’icône du type, ou null pour ne pas en afficher
            </p>
          </div>
          <div class="space-y-2">
            <SimpleBanner
              type="warning"
              appearance="outline"
            >
              Il est recommandé d'avoir une description d'au moins 200 caractères.
            </SimpleBanner>
            <SimpleBanner
              type="neutral"
              appearance="outline"
            >
              Le nom est visible par tous.
            </SimpleBanner>
            <p class="example-source">
              appearance="outline" · message discret sous un champ de formulaire
            </p>
          </div>
          <div>
            <div class="flex flex-wrap items-start gap-4">
              <div class="w-full max-w-[34rem]">
                <BannerAction
                  type="warning"
                  title="Archiver le jeu de données"
                >
                  Un jeu de données archivé n'est plus indexé mais reste accessible aux utilisateurs avec un lien direct.
                  <template #button>
                    <BrandedButton :icon="RiArchiveLine">
                      Archiver
                    </BrandedButton>
                  </template>
                </BannerAction>
              </div>
              <div class="w-full max-w-[20rem]">
                <BannerAction
                  type="warning"
                  title="Archiver le jeu de données"
                >
                  Un jeu de données archivé n'est plus indexé mais reste accessible aux utilisateurs avec un lien direct.
                  <template #button>
                    <BrandedButton :icon="RiArchiveLine">
                      Archiver
                    </BrandedButton>
                  </template>
                </BannerAction>
              </div>
            </div>
            <p class="example-source">
              pas de taille à choisir · la même bannière s’adapte à la largeur qu’on lui donne : au-dessous de 420 px, marges et espacements se resserrent et l’action passe sous le texte
            </p>
          </div>
          <div>
            <SimpleBanner
              type="warning"
              variant="bar"
            >
              Pour des raisons techniques, la création de nouveaux contenus est actuellement désactivée.
              <template #action>
                <a href="#options">Contacter le support</a>
              </template>
            </SimpleBanner>
            <p class="example-source">
              variant="bar" et slot #action · components/BannerReadOnly.vue
            </p>
          </div>
          <div>
            <BannerAction
              type="neutral"
              title="Créer un DOI"
              disabled
            >
              Ce jeu de données doit être public pour recevoir un DOI.
              <template #button>
                <BrandedButton :icon="RiFingerprintLine">
                  Créer un DOI
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              disabled · l’action n’est pas disponible pour l’instant : la bannière passe en gris et désactive ses boutons
            </p>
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
          Le lien garde la couleur du texte et se distingue par sa graisse medium et un soulignement plus clair, qui fonce au survol (d’après les bannières de projet de Geist).
          Les boutons d’une bannière sont toujours <code>tertiary</code>, dans la couleur du texte, avec un fond léger au survol.
        </p>
        <div class="space-y-4">
          <SimpleBanner type="neutral">
            Ce jeu de données provient d'un portail externe.
            <a
              href="https://example.org"
              rel="ugc nofollow noopener"
              target="_blank"
            >Voir la source originale.</a>
          </SimpleBanner>
          <SimpleBanner type="warning">
            Ne signalez qu’en cas d’inquiétude sérieuse.
            <a href="#liens">Voir nos modalités d'utilisation.</a>
          </SimpleBanner>
          <SimpleBanner type="danger">
            La connexion a échoué.
            <a href="#liens">Réinitialiser votre mot de passe</a>
          </SimpleBanner>
          <BannerAction
            type="neutral"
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
          SimpleBanner · neutral (information)
        </h2>
        <p class="text-sm">
          L’information passe en gris, avec l’icône d’information : aide contextuelle, droits insuffisants, bannières pédagogiques des parcours de publication.
        </p>
        <div class="space-y-6">
          <div>
            <SimpleBanner type="neutral">
              Évolution des statistiques et indicateurs d'usage de data.gouv.fr mis à jour quotidiennement.
            </SimpleBanner>
            <p class="example-source">
              pages/dashboard.vue · texte simple
            </p>
          </div>
          <div>
            <SimpleBanner
              type="neutral"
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
              type="neutral"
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
              type="neutral"
              class="mb-4"
              label="Lecture seule"
            >
              Demandez à un administrateur de Observatoire des territoires de vous donner accès à ce jeu de données.
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/AdminUpdateDatasetPage.vue (et pages API, réutilisation) · libellé court
            </p>
          </div>
          <div>
            <BannerAction type="neutral">
              Vous consultez une ressource spécifique.
              <template #button>
                <BrandedButton
                  :icon="RiCloseCircleLine"
                  href="#primary"
                >
                  Voir toutes les ressources
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              components/Datasets/LegacyResourceList.vue (et DiscussionsList) · texte + bouton : passé en BannerAction, le bouton passe sous le texte quand la place manque
            </p>
          </div>
          <div>
            <SimpleBanner
              type="neutral"
              class="mb-4"
              title="Qu’est-ce qu’un jeu de données ?"
            >
              Sur data.gouv.fr un jeu de données est un ensemble de fichiers.
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/DescribeDataset.vue (et 10 autres étapes de publication) · bannière pédagogique : l’illustration laisse place à une bannière d’information avec titre
            </p>
          </div>
          <div>
            <SimpleBanner
              type="success"
              title="Votre jeu de données est maintenant créé !"
            >
              Vous pouvez maintenant le publier ou le sauvegarder en brouillon.
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/New/Step4CompletePublication.vue (et fins de parcours API, réutilisation, moissonneur) · confirmation de création : passe en <code>success</code>
            </p>
          </div>
          <div>
            <SimpleBanner
              type="neutral"
              title="La prévisualisation de votre moissonneur est en cours."
            >
              Cela peut prendre quelques instants.
            </SimpleBanner>
            <p class="example-source">
              components/Harvesters/PreviewLoader.vue · chargement : titre et texte, le squelette en dessous montre l’attente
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
          Colonne de la page jeu de données
        </h2>
        <p class="text-sm">
          Les quatre bannières empilées (portail externe, qualité des métadonnées, transport, écologie) deviennent une seule bannière « Provenance ». Les blocs repliables de la page API passent en <code>neutral</code>.
        </p>
        <div class="grid gap-8 md:grid-cols-2">
          <div class="max-w-sm space-y-4">
            <SimpleBanner
              type="neutral"
              title="Provenance"
            >
              <p>
                Ce jeu de données provient d'un portail externe.
                <a
                  href="https://example.org"
                  rel="ugc nofollow noopener"
                  target="_blank"
                >Voir la source originale.</a>
              </p>
              <p>
                La qualité des métadonnées peut être trompeuse car les métadonnées de la source originale peuvent avoir été perdues lors de leur récupération. Nous travaillons actuellement à améliorer la situation.
              </p>
              <TranslationT
                keypath="Consulter ce jeu de données sur {link} pour bénéficier d'informations supplémentaires : métadonnées enrichies, visualisations, etc."
                tag="p"
              >
                <template #link>
                  <!-- eslint-disable-next-line vue/singleline-html-element-content-newline -->
                  <CdataLink href="https://ecologie.data.gouv.fr">ecologie.data.gouv.fr</CdataLink>
                </template>
              </TranslationT>
            </SimpleBanner>
            <p class="example-source">
              pages/datasets/[did].vue · colonne de droite : une bannière « Provenance »
            </p>
          </div>
          <div>
            <SimpleBanner
              type="neutral"
              :icon="null"
            >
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
              appearance="outline"
              class="mt-2"
            >
              Il est recommandé d'avoir une description d'au moins 200 caractères.
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/DescribeDataset.vue (et une vingtaine de champs de formulaire) · sous un champ : en contour
            </p>
          </div>
          <div class="max-w-sm">
            <SimpleBanner
              type="warning"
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
            >
              Ne signalez qu’en cas d’inquiétude sérieuse.
              <CdataLink to="/pages/legal/cgu/">
                Voir nos modalités d'utilisation.
              </CdataLink>
            </SimpleBanner>
            <p class="example-source">
              components/Spam/ReportModal.vue · texte + lien interne : garde maintenant son icône
            </p>
          </div>
          <div class="max-w-xl">
            <SimpleBanner
              type="warning"
              class="mb-4"
            >
              <p>
                Les séries de ce graphique n’ont pas toutes le même type ou le même filtre : le formulaire, qui applique un type et un filtre à toutes les séries, ne peut pas l’enregistrer sans les écraser.
              </p>
            </SimpleBanner>
            <BannerAction
              type="warning"
              role="alert"
            >
              Le titre et la description sont obligatoires pour enregistrer le graphique.
              À compléter : titre et description.
              <template #button>
                <BrandedButton>
                  Compléter
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              components/Charts/ChartConfigurator.vue · pied du formulaire de graphique : un message et une action, donc une BannerAction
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
              <template #title>
                Copiez ce token maintenant, il ne sera plus affiché.
              </template>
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
              class="mt-2"
              type="warning"
              title="Une organisation avec ce SIRET existe déjà sur data.gouv.fr"
            >
              <ul class="list-none !p-0">
                <li>
                  <a
                    href="#warning"
                  >Observatoire des territoires</a>
                </li>
              </ul>
            </SimpleBanner>
            <p class="example-source">
              components/Organization/New/Step2DescribeOrganization.vue · prop <code>title</code> + liste
            </p>
          </div>
          <div>
            <SimpleBanner
              type="warning"
              variant="bar"
            >
              Pour des raisons techniques, la création de nouveaux contenus est actuellement désactivée.
              <template #action>
                <a href="#warning">Contacter le support</a>
              </template>
            </SimpleBanner>
            <SimpleBanner
              type="neutral"
              variant="bar"
              class="mt-4"
              title="Prévisualisation"
            >
              Dernière mise à jour le 12 novembre 2026.
            </SimpleBanner>
            <p class="example-source">
              datagouv-components/…/TabularPreviewDateBanner.vue · haut de l’aperçu d’un fichier : variante <code>bar</code>
            </p>
            <p class="example-source">
              components/BannerReadOnly.vue · bannière du site en lecture seule : variante <code>bar</code>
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
              role="alert"
              class="mb-4"
              title="Des erreurs sont survenues"
            >
              <ul>
                <li>La colonne « date » contient des valeurs qui ne sont pas des dates.</li>
                <li>La colonne « code_insee » est obligatoire.</li>
              </ul>
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/TabularEditor.client.vue (et Structured/Step2LoadData) · liste d’erreurs : titre et icône ; remplace aussi l’alerte DSFR des étapes de publication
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
          Contenus structurés en gris : réponse de la page support, accès restreint (passé en BannerAction avec une icône de cadenas).
        </p>
        <div class="space-y-6">
          <div class="max-w-2xl">
            <SimpleBanner
              type="neutral"
              title="Explication"
            >
              <MarkdownViewer
                :content="supportAnswer"
                follow-links
              />
              <div class="mt-2">
                <BrandedButton href="#gray-pink">
                  Publier des données
                </BrandedButton>
              </div>
            </SimpleBanner>
            <p class="example-source">
              components/Support/Choices.vue · réponse de la page support : le titre passe dans <code>title</code>
            </p>
          </div>
          <div>
            <BannerAction
              type="neutral"
              :icon="RiLockLine"
              title="Ces données ne sont accessibles que sur habilitation"
            >
              Ces données contiennent des informations protégées par le secret statistique.
              <AppLink
                to="https://guides.data.gouv.fr"
                external
              >
                En savoir plus
              </AppLink>
              <template #button>
                <BrandedButton
                  :icon="RiExternalLinkLine"
                  icon-right
                  href="https://example.org"
                  rel="ugc nofollow noopener"
                >
                  Faire une demande d'habilitation
                </BrandedButton>
              </template>
            </BannerAction>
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
          Message avec une action (41 usages), surtout dans les pages d’administration : visibilité, archivage, restauration, suppression, transfert.
        </p>
        <div class="space-y-6">
          <div>
            <BannerAction
              class="mb-4"
              type="neutral"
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
              components/Datasets/AdminUpdateDatasetPage.vue (et API, réutilisation) · neutral ; passe en disabled quand un DOI la verrouille
            </p>
          </div>
          <div>
            <BannerAction
              type="neutral"
              class="mb-4"
              :icon="RiSendPlaneLine"
              title="Transférer le jeu de données"
            >
              Cette action est définitive.
              <template #button>
                <BrandedButton :icon="RiSendPlaneLine">
                  Transférer
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              components/TransferBanner.vue · icône d’envoi
            </p>
          </div>
          <div>
            <BannerAction
              type="neutral"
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
              type="neutral"
              :title="newExplorer ? 'Vous utilisez la nouvelle navigation dans les ressources' : 'Vous utilisez l\'ancienne navigation dans les ressources'"
            >
              <a
                v-if="newExplorer"
                href="#banner-action"
              >Donner votre avis</a>
              <template #button>
                <BrandedButton @click="newExplorer = !newExplorer">
                  {{ newExplorer ? "Revenir sur l'ancienne navigation" : "Utiliser la nouvelle navigation" }}
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              pages/datasets/[did]/index.vue · une seule action ; « Donner votre avis » passe en lien dans le texte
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
                <BrandedButton>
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
              <div class="mt-1 flex flex-wrap gap-x-2">
                <span>Autres actions&nbsp;:</span>
                <button
                  type="button"
                  class="banner-link"
                >
                  Cacher l'objet
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  class="banner-link"
                >
                  Supprimer l'objet
                </button>
              </div>
              <template #button>
                <BrandedButton :icon="RiCheckLine">
                  Rejeter le signalement
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              components/Spam/PendingReportsBanner.vue · une seule action ; cacher et supprimer passent en liens
            </p>
          </div>
          <div>
            <BannerAction
              type="danger"
              class="mb-4"
              title="Supprimer le jeu de données"
            >
              Cette action est définitive.
              <template #button>
                <BrandedButton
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
              Cette action est définitive.
              <template #button>
                <BrandedButton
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
import { AppLink, Badge, BannerAction, BrandedButton, CopyButton, MarkdownViewer, SimpleBanner, TranslationT } from '@datagouv/components-next'
import { RiArchiveLine, RiArrowDownSLine, RiArrowUpSLine, RiCheckLine, RiCloseCircleLine, RiDeleteBin6Line, RiExternalLinkLine, RiFingerprintLine, RiLockLine, RiSendPlaneLine } from '@remixicon/vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'

const simpleTypes = ['neutral', 'primary', 'success', 'warning', 'danger'] as const

const summary = [
  { id: 'apercu', label: 'Aperçu' },
  { id: 'usage', label: 'Quand utiliser quoi' },
  { id: 'options', label: 'Options' },
  { id: 'liens', label: 'Liens' },
  { id: 'primary', label: 'Information' },
  { id: 'primary-frame', label: 'Colonne jeu de données' },
  { id: 'warning', label: 'warning' },
  { id: 'success', label: 'success' },
  { id: 'danger', label: 'danger' },
  { id: 'gray-pink', label: 'Contenus structurés' },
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
