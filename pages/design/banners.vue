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
          Aperçu : les six types
        </h2>
        <p class="text-sm">
          Les tons de <code>Badge</code>, avec les mêmes couleurs, et les mêmes pour <code>BannerAction</code>, sauf <code>neutral</code> et <code>pink</code>, sur fond blanc pour alléger les bannières d’information et d’accès restreint. <code>pink</code> est réservé à l’accès restreint, avec l’icône du cadenas. Les anciens noms restent acceptés :
          <code>primary-frame</code> devient <code>primary</code>, <code>gray</code> devient <code>neutral</code>.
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
                <td><code>SimpleBanner</code>, un texte simple ; <code>appearance="outline"</code> sous un champ de formulaire</td>
              </tr>
              <tr>
                <td>Un message suivi d’une seule action</td>
                <td><code>BannerAction</code> : un titre, un texte et un bouton</td>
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
          <li><strong>Le type selon le sens</strong> : <code>neutral</code> pour une information, <code>warning</code> pour une conséquence à prendre en compte, <code>danger</code> pour un problème à corriger, <code>success</code> pour une réussite. <code>primary</code> pour une invitation à faire quelque chose d’utile, sans urgence : sécuriser son compte, personnaliser sa page, donner son avis, demander une validation. L’information, les états et les actions de gestion restent en <code>neutral</code> ; une action définitive (créer un DOI) n’est jamais mise en avant. <code>pink</code> est un cas particulier, réservé aux données en accès restreint.</li>
          <li><strong>Un sujet, une bannière</strong> : trois bannières empilées signalent un problème d’organisation de la page, pas de rédaction.</li>
          <li><strong>Une seule action</strong> par bannière, un bouton <code>secondary</code> sans icône ; une action secondaire devient un lien dans le texte. Quand l’action passe sous le texte, le bouton prend toute la largeur de la bannière, sous l’icône aussi.</li>
          <li><strong>Pas de bouton de fermeture</strong> : la bannière disparaît quand la situation change.</li>
          <li><strong>Deux formes, pas plus</strong> : un message est un texte simple (une ou deux phrases, sans gras, un lien éventuel à la fin) ; une action est un titre en gras, un texte et un bouton. Le gras et les deux lignes annoncent toujours une action.</li>
          <li><strong>Une phrase, à la voix active</strong>, qui dit la conséquence ; pas de formules de précaution (« Attention, », « Merci de »).</li>
          <li><strong>Toujours une icône et un bloc de texte</strong> : une liste est introduite par une phrase qui finit par deux-points ; un panneau qui n’est pas un message prend <code>:icon="null"</code>.</li>
          <li><strong>Mêmes libellés d’une page à l’autre</strong> : article défini dans les titres (« Supprimer la réutilisation », « Restaurer l’API ») ; une action irréversible est « définitive », dans la bannière comme dans sa modale, dont le titre est « Êtes-vous sûr de vouloir… ? ».</li>
          <li><strong>Le texte suit l’état</strong> : le titre dit l’état (« Jeu de données public », « API en brouillon ») et le texte sa conséquence ; une bannière qui change d’action (archiver, désarchiver) change aussi de texte.</li>
          <li><strong>Ponctuation</strong> : une phrase finit par un point, un libellé ou un titre court n’en a pas ; espace insécable avant « : », « ? » et « ! » ; apostrophe droite.</li>
          <li><strong>Un seul gras</strong> : le titre d’une action, en gras (700) ; les liens et les boutons en graisse moyenne (500), sauf un lien dans un titre, qui garde le gras du titre ; pas de gras dans le texte.</li>
          <li><strong>Une idée par paragraphe</strong> : chaque idée dans un <code>&lt;p&gt;</code>, espacés de 8 px ; des phrases liées restent dans le même paragraphe ; pas de <code>&lt;div class="mt-1"&gt;</code> ni de <code>&lt;br&gt;</code>. Le titre est à 4 px du texte.</li>
          <li><strong>Les icônes</strong> : celle du type, sauf quand une icône propre dit ce que le type ne peut pas dire, et seulement sur une bannière <code>neutral</code> ou <code>primary</code> (ailleurs, l’icône du type dit le ton même sans la couleur) : envoi du transfert, œil ou œil barré de la visibilité, empreinte du DOI, bouclier de la sécurité du compte, horloge d’une validation en attente. Aucune icône dans les boutons d’une bannière.</li>
          <li><strong>Une seule taille</strong> : toutes les bannières ont les mêmes marges, le même texte (14 px) et la même icône, sauf le bandeau pleine largeur (<code>variant="bar"</code>). Pas de classe de taille de texte dans une bannière. Seule la largeur du conteneur, pas celle de l’écran, les fait varier : au-dessous de 420 px, marges et espacements se resserrent ; au-dessous de 560 px, une BannerAction passe son action sous le texte. <code>size</code> n’a plus d’effet.</li>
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
            >
              Vous êtes en lecture seule. Demandez à un administrateur de l’organisation Observatoire des territoires de vous donner accès à ce jeu de données.
            </SimpleBanner>
            <p class="example-source">
              pages d’administration en lecture seule · un message est un texte simple ; <code>title</code> et <code>label</code> restent acceptés pour les projets qui les utilisent, mais cdata ne s’en sert plus
            </p>
          </div>
          <div class="space-y-2">
            <SimpleBanner
              type="neutral"
              :icon="RiEyeOffLine"
            >
              Ce jeu de données est en brouillon : seuls les membres de l’organisation le voient.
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
                  Archiver retire le jeu de données des résultats de recherche ; il reste accessible avec un lien direct.
                  <template #button>
                    <BrandedButton>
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
                  Archiver retire le jeu de données des résultats de recherche ; il reste accessible avec un lien direct.
                  <template #button>
                    <BrandedButton>
                      Archiver
                    </BrandedButton>
                  </template>
                </BannerAction>
              </div>
            </div>
            <p class="example-source">
              pas de taille à choisir · la même bannière s’adapte à la largeur qu’on lui donne : une BannerAction passe son action sous le texte au-dessous de 560 px, et toutes les bannières resserrent leurs marges au-dessous de 420 px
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
            <SimpleBanner
              type="primary"
              variant="bar"
            >
              Aidez-nous à améliorer data.gouv.fr en répondant à notre <a href="#options">enquête annuelle</a>.
            </SimpleBanner>
            <p class="example-source">
              components/SiteHeader/SiteHeader.vue · annonce de tout le site, réglée dans la configuration : un bandeau primary (avant, un bloc bleu plein fait à la main)
            </p>
          </div>
          <div>
            <BannerAction
              type="neutral"
              :icon="RiFingerprintLine"
              title="Créer un DOI"
              disabled
            >
              Ce jeu de données doit être public pour recevoir un DOI.
              <template #button>
                <BrandedButton>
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
          Les boutons d’une bannière sont des <code>secondary</code> compacts, sans icône ; quand l’action passe sous le texte, le bouton prend toute la largeur de la bannière, sous l’icône aussi. Le texte d’un lien ne contient pas le point final, et un lien qui ouvre un nouvel onglet le dit (icône et mention pour les lecteurs d’écran).
        </p>
        <div class="space-y-4">
          <SimpleBanner type="neutral">
            Ce jeu de données provient d'un portail externe.
            <a
              href="https://example.org"
              rel="ugc nofollow noopener"
              target="_blank"
            >Voir la source originale</a>.
          </SimpleBanner>
          <SimpleBanner type="warning">
            Ne signalez qu’en cas d’inquiétude sérieuse.
            <a href="#liens">Voir nos modalités d'utilisation</a>.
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

      <!-- information -->
      <section
        id="information"
        data-testid="simple-banner-primary"
      >
        <h2 class="!mb-1">
          SimpleBanner · neutral (information)
        </h2>
        <p class="text-sm">
          L’information, en gris sur fond blanc avec l’icône d’information : aide contextuelle, droits insuffisants, textes d’aide des parcours de publication, attente d’un traitement.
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
              Associez tous les jeux de données utilisés : cela aide à comprendre les croisements nécessaires et améliore la visibilité de votre réutilisation.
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
                    href="#information"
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
            >
              Vous êtes en lecture seule. Demandez à un administrateur de l’organisation Observatoire des territoires de vous donner accès à ce jeu de données.
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/AdminUpdateDatasetPage.vue (et pages API, réutilisation) · libellé court
            </p>
          </div>
          <div>
            <BannerAction
              type="neutral"
              title="Vous consultez une seule ressource"
            >
              Les autres ressources de ce jeu de données sont masquées.
              <template #button>
                <BrandedButton
                  href="#information"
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
            >
              Sur data.gouv.fr, un jeu de données est un ensemble de fichiers.
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/DescribeDataset.vue (et 10 autres étapes de publication) · bannière pédagogique : l’illustration laisse place à une bannière d’information avec titre
            </p>
          </div>
          <div>
            <SimpleBanner
              type="neutral"
            >
              La prévisualisation de votre moissonneur est en cours. Cela peut prendre quelques instants.
            </SimpleBanner>
            <p class="example-source">
              components/Harvesters/PreviewLoader.vue · chargement : titre et texte, le squelette en dessous montre l’attente
            </p>
          </div>
        </div>
      </section>

      <!-- colonne jeu de données -->
      <section
        id="colonne-jdd"
        data-testid="simple-banner-dataset-sidebar"
      >
        <h2 class="!mb-1">
          Colonne de la page jeu de données
        </h2>
        <p class="text-sm">
          Les quatre bannières empilées (portail externe, qualité des métadonnées, transport, écologie) deviennent une seule bannière « Provenance ». Les blocs repliables de la page API ne sont pas des messages : ils n’ont pas d’icône (<code>:icon="null"</code>).
        </p>
        <div class="grid gap-8 md:grid-cols-2">
          <div class="max-w-sm space-y-4">
            <SimpleBanner
              type="neutral"
            >
              <p>
                Ce jeu de données provient d'un portail externe.
                <a
                  href="https://example.org"
                  rel="ugc nofollow noopener"
                  target="_blank"
                >Voir la source originale</a>.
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
          Avertissement (31 usages) : recommandations des formulaires, responsabilité, signalement, données indisponibles.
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
              <!-- eslint-disable-next-line vue/singleline-html-element-content-newline -->
              <CdataLink to="/pages/legal/cgu/">Voir nos modalités d'utilisation</CdataLink>.
            </SimpleBanner>
            <p class="example-source">
              components/Spam/ReportModal.vue · texte + lien interne : garde maintenant son icône
            </p>
          </div>
          <div>
            <SimpleBanner type="warning">
              Aucun schéma n'a été sélectionné. Revenez à l'étape précédente pour en choisir un.
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/Structured/Step2Sheet.vue · étape bloquée
            </p>
          </div>
          <div class="max-w-xl">
            <SimpleBanner type="warning">
              <p>
                Copiez ce token maintenant : il ne sera plus affiché.
              </p>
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
            >
              <p>Une organisation avec ce SIRET existe déjà sur data.gouv.fr&nbsp;:</p>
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
            >
              Aperçu mis à jour le 12 novembre 2026.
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
          Réussite (11 usages) : fins de parcours de publication, envois d’e-mail, SIRET vérifié.
        </p>
        <div class="max-w-xl space-y-6">
          <div>
            <SimpleBanner
              type="success"
            >
              Votre jeu de données a été créé ! Vous pouvez maintenant le publier ou le sauvegarder en brouillon.
            </SimpleBanner>
            <p class="example-source">
              components/Datasets/New/Step4CompletePublication.vue (et fins de parcours API, réutilisation, moissonneur) · confirmation de création : passe en <code>success</code>
            </p>
          </div>
          <div class="space-y-2">
            <SimpleBanner
              type="success"
            >
              Le SIRET n°13002526500013 correspond à Direction interministérielle du numérique (Service public).
            </SimpleBanner>
            <SimpleBanner type="warning">
              Aucune organisation ne correspond à ce SIRET sur annuaire-entreprises.data.gouv.fr.
            </SimpleBanner>
            <p class="example-source">
              components/Organization/New/Step2DescribeOrganization.vue · résultat de la vérification du SIRET, sous le champ (avant, un bloc gris centré fait à la main)
            </p>
          </div>
          <div>
            <SimpleBanner type="success">
              Nous vous avons envoyé un e-mail pour confirmer votre adresse.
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
          Erreur (27 usages) : erreurs de connexion et de compte, échecs de génération, erreurs de chargement.
        </p>
        <div class="space-y-6">
          <div class="max-w-xl">
            <SimpleBanner
              type="danger"
              class="mb-4"
            >
              <p>
                Les séries n'ont pas toutes le même type ou le même filtre. Publier depuis ce formulaire leur donnerait à toutes le même.
              </p>
            </SimpleBanner>
            <BannerAction
              type="danger"
              role="alert"
              title="Titre et description obligatoires pour publier"
            >
              À compléter : titre et description.
              <template #button>
                <BrandedButton>
                  Compléter
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              components/Charts/ChartConfigurator.vue · panneau de publication des graphiques : la publication est bloquée tant que ce n’est pas corrigé, donc danger ; un message et une action, donc une BannerAction
            </p>
          </div>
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
              La génération des mots-clés a échoué. Réessayez ou signalez le problème.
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
            >
              <p>Corrigez ces 2 points pour continuer :</p>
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
        id="contenus-structures"
        data-testid="simple-banner-gray-pink"
      >
        <h2 class="!mb-1">
          Cas particuliers
        </h2>
        <p class="text-sm">
          Une réponse en Markdown suivie d’un lien (la page support), et l’accès restreint : une BannerAction rose (<code>pink</code>) sur fond blanc, le seul usage de ce type.
        </p>
        <div class="space-y-6">
          <div class="max-w-2xl">
            <SimpleBanner type="neutral">
              <MarkdownViewer
                :content="supportAnswer"
                follow-links
              />
              <p class="mt-2">
                <a href="#contenus-structures">Publier des données</a>
              </p>
            </SimpleBanner>
            <p class="example-source">
              components/Support/Choices.vue · réponse de la page support : un message, la réponse puis un lien
            </p>
          </div>
          <div>
            <BannerAction
              type="pink"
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
                  href="https://example.org"
                  rel="ugc nofollow noopener"
                  new-tab
                >
                  Demander l'accès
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
          Message avec une action (42 usages), surtout dans les pages d’administration : visibilité, archivage, restauration, suppression, transfert.
        </p>
        <div class="space-y-6">
          <div>
            <BannerAction
              class="mb-4"
              type="neutral"
              :icon="RiEyeLine"
              title="Jeu de données public"
            >
              <p>
                N'importe qui sur Internet peut voir ce jeu de données.
              </p>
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
                <BrandedButton>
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
              :icon="RiFingerprintLine"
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
              Archiver retire le jeu de données des résultats de recherche ; il reste accessible avec un lien direct.
              <template #button>
                <BrandedButton>
                  Archiver
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              components/Datasets/AdminUpdateDatasetPage.vue (et API, réutilisation, restaurations) · warning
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
              pages/admin/me/notifications.vue · warning
            </p>
          </div>
          <div class="max-w-xl">
            <BannerAction type="warning">
              <template #title>
                Signalé : Contenu indésirable
              </template>
              <p>
                Ce jeu de données contient des liens publicitaires.
                Signalé il y a 2 jours par <a href="#banner-action">Camille Martin</a>
              </p>
              <div class="mt-2 flex flex-wrap gap-x-2">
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
                <BrandedButton>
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
                <BrandedButton>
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
                <BrandedButton>
                  Supprimer
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              components/Datasets/FileEditModal.vue · colonne étroite : le bouton passe sous le texte
            </p>
          </div>
          <div>
            <BannerAction
              type="primary"
              :icon="RiShieldCheckLine"
              title="Authentification deux facteurs"
            >
              Protégez votre compte avec un code en plus de votre mot de passe.
              <template #button>
                <BrandedButton>
                  Configurer
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              components/User/AdminUserProfilePage.vue (et « Se connecter uniquement avec ProConnect ») · primary : une invitation : sécuriser son compte
            </p>
          </div>
          <div>
            <BannerAction
              type="primary"
              title="Personnalisez votre page de présentation"
            >
              Ajoutez des blocs de texte, des liens ou des images pour présenter votre organisation au public.
              <template #button>
                <BrandedButton>Personnaliser la page</BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              pages/admin/organizations/[oid]/profile/index.vue · primary : une invitation, tant que la page n’est pas publiée
            </p>
          </div>
          <div>
            <BannerAction
              type="primary"
              title="Vous cherchez votre numéro SIRET ?"
            >
              L’Annuaire des Entreprises vous permet de retrouver facilement des numéros de SIRET depuis la base de l’Insee.
              <template #button>
                <BrandedButton
                  href="https://annuaire-entreprises.data.gouv.fr"
                  new-tab
                >
                  Consulter l’Annuaire
                </BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              components/RecommendationExternal.vue · recommandation d’un autre service, sous certaines fiches (Sirene) : primary (avant, un grand bloc bleu fait à la main)
            </p>
          </div>
          <div>
            <BannerAction
              type="primary"
              :icon="RiTimeLine"
              title="Moissonneur en attente de validation"
            >
              Si vous souhaitez que nous validions votre moissonneur, dites-le-nous avec le formulaire de contact. Vous serez notifié de notre décision.
              <template #button>
                <BrandedButton>Demander la validation</BrandedButton>
              </template>
            </BannerAction>
            <p class="example-source">
              pages/admin/harvesters/[id].vue · primary avec une icône propre : l’étape suivante proposée
            </p>
          </div>
        </div>
      </section>
      <!-- Les plus chargées -->
      <section
        id="chargees"
        data-testid="banner-heaviest"
      >
        <h2 class="!mb-1">
          Les bannières les plus chargées
        </h2>
        <p class="text-sm max-w-3xl">
          Les six bannières qui portent le plus d’éléments, dans leurs différents états, pour décider au cas par cas ce qu’on garde, ce qu’on déplace et ce qu’on retire. Sous chaque bannière : ce qu’elle contient et les points à trancher.
        </p>
        <div class="space-y-12">
          <!-- 1. Rapport du tableur -->
          <article class="heavy">
            <h3 class="heavy__title">
              1. Rapport de validation du tableur
            </h3>
            <p class="example-source">
              components/Datasets/TabularEditor.client.vue · BannerAction, type danger ou warning selon les erreurs
            </p>
            <div class="heavy__states">
              <div>
                <p class="heavy__state">
                  Erreurs dans les lignes (danger), tableau déplié
                </p>
                <BannerAction type="danger">
                  <template #title>
                    <button
                      type="button"
                      class="flex items-center gap-1 text-left"
                      :aria-expanded="tabularOpen"
                      @click="tabularOpen = !tabularOpen"
                    >
                      3 erreurs trouvées dans le fichier
                      <RiArrowDownSLine
                        class="size-4 shrink-0 transition-transform"
                        :class="{ 'rotate-180': tabularOpen }"
                      />
                    </button>
                  </template>
                  2 colonnes ne sont pas reconnues par le schéma : « date_maj », « commentaire ».
                  <div
                    v-if="tabularOpen"
                    class="fr-table mt-1 fr-mb-0"
                  >
                    <table>
                      <thead>
                        <tr>
                          <th>Ligne</th>
                          <th>Colonne</th>
                          <th>Type</th>
                          <th>Erreur</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>12</td>
                          <td>siret</td>
                          <td>Format</td>
                          <td>Le SIRET doit contenir 14 chiffres.</td>
                        </tr>
                        <tr>
                          <td>27</td>
                          <td>date</td>
                          <td>Type</td>
                          <td>« 31/02/2024 » n’est pas une date.</td>
                        </tr>
                        <tr>
                          <td>27</td>
                          <td>commune</td>
                          <td>Obligatoire</td>
                          <td>La valeur est obligatoire.</td>
                        </tr>
                      </tbody>
                    </table>
                    <p class="mt-2">
                      Seules les 50 premières erreurs sont affichées.
                    </p>
                  </div>
                  <template #button>
                    <BrandedButton>Changer de schéma</BrandedButton>
                  </template>
                </BannerAction>
              </div>
              <div>
                <p class="heavy__state">
                  Colonnes non reconnues seulement (warning)
                </p>
                <BannerAction type="warning">
                  <template #title>
                    Le fichier est conforme, mais 2 colonnes ne sont pas reconnues
                  </template>
                  « date_maj » et « commentaire » ne font pas partie du schéma.
                  <template #button>
                    <BrandedButton>Changer de schéma</BrandedButton>
                  </template>
                </BannerAction>
              </div>
            </div>
            <div class="heavy__notes">
              <div>
                <h4>Ce qu’elle contient</h4>
                <ul>
                  <li>un titre qui est aussi le bouton du dépliant</li>
                  <li>une phrase sur les colonnes non reconnues</li>
                  <li>un tableau de 4 colonnes, jusqu’à 50 lignes</li>
                  <li>une note de troncature</li>
                  <li>l’action « Changer de schéma »</li>
                </ul>
              </div>
              <div>
                <h4>À trancher</h4>
                <ul>
                  <li>Le tableau d’erreurs a-t-il sa place dans une bannière, ou sous elle, dans le contenu de l’étape ?</li>
                  <li>Un titre qui sert de bouton de dépliant : garder, ou un lien « Voir les erreurs » dans le texte ?</li>
                </ul>
              </div>
            </div>
          </article>

          <!-- 2. Signalements -->
          <article class="heavy">
            <h3 class="heavy__title">
              2. Signalement en attente
            </h3>
            <p class="example-source">
              components/Spam/PendingReportsBanner.vue · BannerAction warning, en haut des pages d’administration d’un contenu signalé
            </p>
            <div class="heavy__states">
              <div>
                <p class="heavy__state">
                  Tous les éléments (administrateur du site, jeu de données avec DOI)
                </p>
                <BannerAction type="warning">
                  <template #title>
                    Signalé : Contenu indésirable
                  </template>
                  <p>
                    Ce jeu de données contient des liens publicitaires.
                    Signalé il y a 2 jours par <a href="#banner-action">Camille Martin</a>
                  </p>
                  <p>
                    <a href="#chargees">Voir les 3 signalements en attente</a>
                  </p>
                  <p>
                    Porteur d’un DOI : ce jeu de données ne peut être ni caché ni supprimé, seulement archivé.
                  </p>
                  <div class="mt-2 flex flex-wrap gap-x-2">
                    <span>Autres actions&nbsp;:</span>
                    <button
                      type="button"
                      class="banner-link"
                    >
                      Cacher l’objet
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      class="banner-link"
                    >
                      Supprimer l’objet
                    </button>
                  </div>
                  <template #button>
                    <BrandedButton>
                      Rejeter le signalement
                    </BrandedButton>
                  </template>
                </BannerAction>
              </div>
              <div>
                <p class="heavy__state">
                  Le cas le plus courant (un seul signalement, sans DOI)
                </p>
                <BannerAction type="warning">
                  <template #title>
                    Signalé : Contenu indésirable
                  </template>
                  <p>
                    Ce jeu de données contient des liens publicitaires.
                    Signalé il y a 2 jours par <a href="#banner-action">Camille Martin</a>
                  </p>
                  <template #button>
                    <BrandedButton>
                      Rejeter le signalement
                    </BrandedButton>
                  </template>
                </BannerAction>
              </div>
            </div>
            <div class="heavy__notes">
              <div>
                <h4>Ce qu’elle contient</h4>
                <ul>
                  <li>un titre avec la raison du signalement</li>
                  <li>le message de la personne qui signale</li>
                  <li>la date et l’auteur, avec son avatar</li>
                  <li>un lien vers les autres signalements</li>
                  <li>une ligne sur le verrou du DOI</li>
                  <li>deux actions secondaires en liens : cacher, supprimer</li>
                  <li>l’action « Rejeter le signalement »</li>
                </ul>
              </div>
              <div>
                <h4>À trancher</h4>
                <ul>
                  <li>Cacher et supprimer : rester dans la bannière, ou seulement sur la page de modération ?</li>
                  <li>La ligne sur le DOI : utile ici, ou suffit-il que « Cacher » et « Supprimer » n’apparaissent pas ?</li>
                  <li>Plusieurs signalements : n’afficher que le lien, sans le détail du premier ?</li>
                </ul>
              </div>
            </div>
          </article>

          <!-- 3. Visibilité -->
          <article class="heavy">
            <h3 class="heavy__title">
              3. Visibilité du jeu de données
            </h3>
            <p class="example-source">
              components/Datasets/AdminUpdateDatasetPage.vue (et API, réutilisation) · BannerAction neutral, désactivée quand un DOI la verrouille
            </p>
            <div class="heavy__states">
              <div>
                <p class="heavy__state">
                  Brouillon
                </p>
                <BannerAction
                  type="neutral"
                  :icon="RiEyeOffLine"
                  title="Jeu de données en brouillon"
                >
                  <p>
                    Seuls vous et les membres de votre organisation pouvez le voir et y contribuer.
                  </p>
                  <template #button>
                    <BrandedButton>Publier le jeu de données</BrandedButton>
                  </template>
                </BannerAction>
              </div>
              <div>
                <p class="heavy__state">
                  Public
                </p>
                <BannerAction
                  type="neutral"
                  :icon="RiEyeLine"
                  title="Jeu de données public"
                >
                  <p>
                    N'importe qui sur Internet peut voir ce jeu de données.
                  </p>
                  <template #button>
                    <BrandedButton>Passer en brouillon</BrandedButton>
                  </template>
                </BannerAction>
              </div>
              <div>
                <p class="heavy__state">
                  Public, verrouillé par un DOI
                </p>
                <BannerAction
                  type="neutral"
                  :icon="RiEyeLine"
                  title="Jeu de données public"
                  disabled
                >
                  <p>
                    N'importe qui sur Internet peut voir ce jeu de données.
                  </p>
                  <p>
                    Un jeu de données porteur d’un DOI ne peut plus repasser en brouillon.
                  </p>
                  <template #button>
                    <BrandedButton>Passer en brouillon</BrandedButton>
                  </template>
                </BannerAction>
              </div>
            </div>
            <div class="heavy__notes">
              <div>
                <h4>Ce qu’elle contient</h4>
                <ul>
                  <li>un titre qui dit l’état (public ou brouillon), avec l’œil ou l’œil barré</li>
                  <li>la conséquence de l’état, en une phrase</li>
                  <li>la raison du verrou, quand il y a un DOI</li>
                  <li>l’action, dont le libellé change avec l’état</li>
                </ul>
              </div>
              <div>
                <h4>À trancher</h4>
                <ul>
                  <li>Verrouillé par un DOI, faut-il encore montrer une action désactivée, ou seulement l’état et la raison ?</li>
                </ul>
              </div>
            </div>
          </article>

          <!-- 4. DOI -->
          <article class="heavy">
            <h3 class="heavy__title">
              4. DOI du jeu de données
            </h3>
            <p class="example-source">
              components/Datasets/AdminUpdateDatasetPage.vue · deux BannerAction neutral : le DOI existant, ou sa création (administrateurs)
            </p>
            <div class="heavy__states">
              <div>
                <p class="heavy__state">
                  DOI créé par data.gouv.fr
                </p>
                <BannerAction
                  type="neutral"
                  :icon="RiFingerprintLine"
                >
                  <template #title>
                    DOI du jeu de données :
                    <a
                      href="https://doi.org/10.5281/datagouv.12345"
                      target="_blank"
                      rel="noopener noreferrer"
                    >10.5281/datagouv.12345</a>
                  </template>
                  Un jeu de données porteur d’un DOI ne peut plus être supprimé ni repassé en brouillon, seulement archivé.
                  <template #button>
                    <BrandedButton>
                      Copier le DOI
                    </BrandedButton>
                  </template>
                </BannerAction>
              </div>
              <div>
                <p class="heavy__state">
                  DOI déclaré par la source du moissonnage
                </p>
                <BannerAction
                  type="neutral"
                  :icon="RiFingerprintLine"
                >
                  <template #title>
                    DOI du jeu de données :
                    <a
                      href="https://doi.org/10.1234/source.987"
                      target="_blank"
                      rel="noopener noreferrer"
                    >10.1234/source.987</a>
                    <Badge
                      size="xs"
                      tone="neutral"
                      class="ml-1"
                    >
                      Moissonné
                    </Badge>
                  </template>
                  Ce DOI est déclaré par la source du moissonnage, qui en reste gestionnaire.
                  <template #button>
                    <BrandedButton>
                      Copier le DOI
                    </BrandedButton>
                  </template>
                </BannerAction>
              </div>
              <div>
                <p class="heavy__state">
                  Création possible, puis bloquée
                </p>
                <div class="space-y-3">
                  <BannerAction
                    type="neutral"
                    :icon="RiFingerprintLine"
                    title="Créer un DOI"
                  >
                    Un DOI est définitif : une fois créé, le jeu de données ne pourra plus être supprimé, seulement archivé.
                    <template #button>
                      <BrandedButton>
                        Créer un DOI
                      </BrandedButton>
                    </template>
                  </BannerAction>
                  <BannerAction
                    type="neutral"
                    :icon="RiFingerprintLine"
                    title="Créer un DOI"
                    disabled
                  >
                    Ce jeu de données doit être public pour recevoir un DOI.
                    <template #button>
                      <BrandedButton>
                        Créer un DOI
                      </BrandedButton>
                    </template>
                  </BannerAction>
                </div>
              </div>
            </div>
            <div class="heavy__notes">
              <div>
                <h4>Ce qu’elle contient</h4>
                <ul>
                  <li>un titre qui contient un lien et parfois un badge</li>
                  <li>la conséquence du DOI, ou qui le gère</li>
                  <li>l’action « Copier le DOI »</li>
                  <li>pour la création : la conséquence, ou la raison du blocage</li>
                </ul>
              </div>
              <div>
                <h4>À trancher</h4>
                <ul>
                  <li>Le verrou du DOI est expliqué dans 3 bannières de la même page (visibilité, DOI, signalement) : n’en garder qu’une ?</li>
                  <li>Un lien et un badge dans le titre : déplacer le DOI dans le texte ?</li>
                </ul>
              </div>
            </div>
          </article>

          <!-- 5. Provenance -->
          <article class="heavy">
            <h3 class="heavy__title">
              5. Provenance
            </h3>
            <p class="example-source">
              pages/datasets/[did].vue · SimpleBanner neutral dans la colonne de droite, de 1 à 4 paragraphes selon le jeu de données
            </p>
            <div class="heavy__states">
              <div class="max-w-sm">
                <p class="heavy__state">
                  Les quatre paragraphes
                </p>
                <SimpleBanner
                  type="neutral"
                >
                  <p>
                    Ce jeu de données provient d’un portail externe.
                    <a
                      href="https://example.org"
                      rel="ugc nofollow noopener"
                      target="_blank"
                    >Voir la source originale</a>.
                  </p>
                  <p>
                    La qualité des métadonnées peut être trompeuse car les métadonnées de la source originale peuvent avoir été perdues lors de leur récupération. Nous travaillons actuellement à améliorer la situation.
                  </p>
                  <p>
                    Consulter ce jeu de données sur <a href="https://transport.data.gouv.fr">le Point d’Accès National aux données de mobilités</a> pour bénéficier d’informations supplémentaires : validations, visualisations, etc.
                  </p>
                  <p>
                    Consulter ce jeu de données sur <a href="https://ecologie.data.gouv.fr">ecologie.data.gouv.fr</a> pour bénéficier d’informations supplémentaires : métadonnées enrichies, visualisations, etc.
                  </p>
                </SimpleBanner>
              </div>
              <div class="max-w-sm">
                <p class="heavy__state">
                  Le cas le plus courant (moissonné)
                </p>
                <SimpleBanner
                  type="neutral"
                >
                  <p>
                    Ce jeu de données provient d’un portail externe.
                    <a
                      href="https://example.org"
                      rel="ugc nofollow noopener"
                      target="_blank"
                    >Voir la source originale</a>.
                  </p>
                </SimpleBanner>
              </div>
            </div>
            <div class="heavy__notes">
              <div>
                <h4>Ce qu’elle contient</h4>
                <ul>
                  <li>jusqu’à 4 paragraphes indépendants, chacun avec son lien</li>
                </ul>
              </div>
              <div>
                <h4>À trancher</h4>
                <ul>
                  <li>La phrase sur la qualité des métadonnées (« Nous travaillons actuellement… ») : la garder, la raccourcir ou la retirer ?</li>
                  <li>Les deux « Consulter ce jeu de données sur… » : une bannière, ou des liens dans les informations du jeu de données ?</li>
                </ul>
              </div>
            </div>
          </article>

          <!-- 6. cartes.gouv.fr -->
          <article class="heavy">
            <h3 class="heavy__title">
              6. Connexion à cartes.gouv.fr
            </h3>
            <p class="example-source">
              components/Datasets/GeopfPanel.vue · BannerAction dont le type, le titre, le texte et l’action changent avec l’état de la connexion
            </p>
            <div class="heavy__states">
              <div>
                <p class="heavy__state">
                  Non connecté (warning)
                </p>
                <BannerAction
                  type="warning"
                  title="Non connecté à cartes.gouv.fr"
                >
                  Connectez-vous pour envoyer des fichiers et récupérer les services publiés sur cartes.gouv.fr.
                  <template #button>
                    <BrandedButton>
                      Se connecter
                    </BrandedButton>
                  </template>
                </BannerAction>
              </div>
              <div>
                <p class="heavy__state">
                  Connecté (neutral)
                </p>
                <BannerAction
                  type="neutral"
                  title="Connecté à cartes.gouv.fr"
                >
                  Vous pouvez envoyer des fichiers vers cartes.gouv.fr depuis la liste ci-dessous.
                  <template #button>
                    <BrandedButton>
                      Se déconnecter
                    </BrandedButton>
                  </template>
                </BannerAction>
              </div>
              <div>
                <p class="heavy__state">
                  Reconnexion requise (danger)
                </p>
                <BannerAction
                  type="danger"
                  title="Reconnexion à cartes.gouv.fr requise"
                >
                  Votre connexion a expiré ou a été révoquée.
                  <template #button>
                    <BrandedButton>
                      Se connecter
                    </BrandedButton>
                  </template>
                </BannerAction>
              </div>
            </div>
            <div class="heavy__notes">
              <div>
                <h4>Ce qu’elle contient</h4>
                <ul>
                  <li>un titre et un texte selon l’état</li>
                  <li>une action selon l’état</li>
                  <li>trois types : warning, neutral, danger</li>
                </ul>
              </div>
              <div>
                <h4>À trancher</h4>
                <ul>
                  <li>Non connecté en orange : est-ce une conséquence à prendre en compte, ou une simple information (neutral) ?</li>
                  <li>Connecté : faut-il encore une bannière, ou un simple état avec « Se déconnecter » dans l’en-tête de la liste ?</li>
                </ul>
              </div>
            </div>
          </article>
        </div>
      </section>
      <!-- Bonnes pratiques -->
      <section
        id="bonnes-pratiques"
        data-testid="banner-practices"
      >
        <h2 class="!mb-1">
          Bonnes pratiques
        </h2>
        <p class="text-sm max-w-3xl">
          Adaptées des bonnes pratiques de la <a href="https://vercel.com/geist/note">Note de Geist</a> (Vercel) à data.gouv.fr. Chaque pratique montre une bannière à faire et une à éviter.
        </p>
        <div class="space-y-10">
          <article class="practice">
            <h3 class="practice__title">
              Placer la bannière à côté de ce qu’elle concerne
            </h3>
            <p class="practice__why">
              Sous le champ, dans la carte ou en tête de la section qu’elle décrit. Un message de toute la page ou de tout le site est un bandeau ; une confirmation passagère, un toast ; la confirmation d’une suppression, une modale.
            </p>
          </article>

          <article class="practice">
            <h3 class="practice__title">
              Choisir le type selon le sens
            </h3>
            <p class="practice__why">
              <code>danger</code> pour un problème à corriger, <code>warning</code> pour une conséquence à prendre en compte, <code>success</code> pour une réussite, <code>neutral</code> pour une information. La couleur ne sert pas à attirer l’œil.
            </p>
            <div class="practice__pair">
              <div>
                <p class="practice__do">
                  À faire
                </p>
                <SimpleBanner type="warning">
                  Archiver retire le jeu de données des résultats de recherche.
                </SimpleBanner>
              </div>
              <div>
                <p class="practice__dont">
                  À éviter
                </p>
                <SimpleBanner type="warning">
                  Ce jeu de données est mis à jour chaque semaine.
                </SimpleBanner>
                <p class="practice__note">
                  Une information, pas une conséquence : <code>neutral</code>.
                </p>
              </div>
            </div>
          </article>

          <article class="practice">
            <h3 class="practice__title">
              Une phrase, à la voix active, qui dit la conséquence
            </h3>
            <p class="practice__why">
              Le texte dit ce qui se passe et pour qui, sans formule de précaution (« Attention », « Merci de », « Veuillez ») ni excuse.
            </p>
            <div class="practice__pair">
              <div>
                <p class="practice__do">
                  À faire
                </p>
                <SimpleBanner type="neutral">
                  Changer la licence modifie les conditions de réutilisation des données.
                </SimpleBanner>
              </div>
              <div>
                <p class="practice__dont">
                  À éviter
                </p>
                <SimpleBanner type="neutral">
                  Attention, merci de bien vouloir noter qu’un changement de licence peut avoir des conséquences.
                </SimpleBanner>
              </div>
            </div>
          </article>

          <article class="practice">
            <h3 class="practice__title">
              Deux formes, pas plus
            </h3>
            <p class="practice__why">
              Un message est un texte simple, sans gras. Une action a un titre en gras, un texte et un bouton. Un titre ou un libellé en gras sur un simple message ajoute une troisième forme, et laisse croire qu’il y a quelque chose à faire.
            </p>
            <div class="practice__pair">
              <div class="space-y-2">
                <p class="practice__do">
                  À faire
                </p>
                <SimpleBanner type="neutral">
                  Vous êtes en lecture seule. Demandez à un administrateur de l’organisation de vous donner accès à ce jeu de données.
                </SimpleBanner>
                <BannerAction
                  type="warning"
                  title="Archiver le jeu de données"
                >
                  Archiver retire le jeu de données des résultats de recherche ; il reste accessible avec un lien direct.
                  <template #button>
                    <BrandedButton>Archiver</BrandedButton>
                  </template>
                </BannerAction>
              </div>
              <div class="space-y-2">
                <p class="practice__dont">
                  À éviter
                </p>
                <SimpleBanner
                  type="neutral"
                  label="Lecture seule"
                >
                  Demandez à un administrateur de l’organisation de vous donner accès à ce jeu de données.
                </SimpleBanner>
                <SimpleBanner
                  type="neutral"
                  title="Qu’est-ce qu’un jeu de données ?"
                >
                  Un jeu de données est un ensemble de fichiers.
                </SimpleBanner>
              </div>
            </div>
          </article>

          <article class="practice">
            <h3 class="practice__title">
              Une seule action, au libellé court
            </h3>
            <p class="practice__why">
              Un seul bouton par bannière ; une action secondaire devient un lien dans le texte. Le libellé tient en un à trois mots et ne répète pas le titre. Pas d’icône dans le bouton : l’icône est celle de la bannière.
            </p>
            <div class="practice__pair">
              <div>
                <p class="practice__do">
                  À faire
                </p>
                <BannerAction
                  type="primary"
                  :icon="RiShieldCheckLine"
                  title="Authentification deux facteurs"
                >
                  Protégez votre compte avec un code en plus de votre mot de passe. <a href="#bonnes-pratiques">En savoir plus</a>
                  <template #button>
                    <BrandedButton>Configurer</BrandedButton>
                  </template>
                </BannerAction>
              </div>
              <div>
                <p class="practice__dont">
                  À éviter
                </p>
                <BannerAction
                  type="primary"
                  :icon="RiShieldCheckLine"
                  title="Authentification deux facteurs"
                >
                  Protégez votre compte avec un code en plus de votre mot de passe.
                  <template #button>
                    <BrandedButton :icon="RiInformationLine">
                      En savoir plus
                    </BrandedButton>
                    <BrandedButton :icon="RiShieldCheckLine">
                      Configurer l’authentification deux facteurs
                    </BrandedButton>
                  </template>
                </BannerAction>
                <p class="practice__note">
                  Deux boutons, des icônes, un libellé qui répète le titre.
                </p>
              </div>
            </div>
          </article>

          <article class="practice">
            <h3 class="practice__title">
              Un sujet, une bannière
            </h3>
            <p class="practice__why">
              Trois bannières empilées sur une même carte signalent un problème d’organisation de la page, pas de rédaction : on les regroupe sous un titre, ou on déplace l’information dans la page.
            </p>
            <div class="practice__pair">
              <div>
                <p class="practice__do">
                  À faire
                </p>
                <SimpleBanner
                  type="neutral"
                >
                  <p>Ce jeu de données provient d’un portail externe. <a href="#bonnes-pratiques">Voir la source originale</a>.</p>
                  <p>Consulter ce jeu de données sur <a href="#bonnes-pratiques">ecologie.data.gouv.fr</a> pour bénéficier d’informations supplémentaires.</p>
                </SimpleBanner>
              </div>
              <div class="space-y-2">
                <p class="practice__dont">
                  À éviter
                </p>
                <SimpleBanner type="neutral">
                  Ce jeu de données provient d’un portail externe. <a href="#bonnes-pratiques">Voir la source originale</a>.
                </SimpleBanner>
                <SimpleBanner type="warning">
                  La qualité des métadonnées peut être trompeuse.
                </SimpleBanner>
                <SimpleBanner type="neutral">
                  Consulter ce jeu de données sur <a href="#bonnes-pratiques">ecologie.data.gouv.fr</a>.
                </SimpleBanner>
              </div>
            </div>
          </article>

          <article class="practice">
            <h3 class="practice__title">
              Pas de bouton de fermeture
            </h3>
            <p class="practice__why">
              La bannière reste tant que la situation dure et disparaît quand elle change. Un bouton « Fermer » entre en concurrence avec le message, et le message revient au prochain chargement.
            </p>
            <div class="practice__pair">
              <div>
                <p class="practice__do">
                  À faire
                </p>
                <SimpleBanner type="warning">
                  Ce jeu de données n’a pas de licence : ses données ne peuvent pas être réutilisées.
                </SimpleBanner>
              </div>
              <div>
                <p class="practice__dont">
                  À éviter
                </p>
                <BannerAction type="warning">
                  Ce jeu de données n’a pas de licence : ses données ne peuvent pas être réutilisées.
                  <template #button>
                    <BrandedButton>Fermer</BrandedButton>
                  </template>
                </BannerAction>
              </div>
            </div>
          </article>
        </div>
      </section>

      <!-- À trancher -->
      <section
        id="a-trancher"
        data-testid="banner-open-questions"
      >
        <h2 class="!mb-1">
          À trancher
        </h2>
        <p class="text-sm max-w-3xl">
          Les questions encore ouvertes sur les bannières, pour en décider ensemble.
        </p>
        <div class="open-questions">
          <div>
            <h3>Les boutons</h3>
            <ul>
              <li><strong>Secondary ou tertiary ?</strong> Les boutons de bannière sont en essai en <code>secondary</code> (bordure noire, fond blanc), plus visibles que les <code>tertiary</code> dans la couleur du texte. Voir les <a href="#banner-action">exemples</a>.</li>
              <li><strong>Sur une bannière colorée</strong>, le secondary garde sa bordure noire : faut-il le teinter de la couleur de la bannière ?</li>
              <li><strong>Une bannière désactivée</strong> affiche son bouton avec le style désactivé commun (fond et bordure gris) : est-ce assez discret ?</li>
            </ul>
          </div>
          <div>
            <h3>Les bannières les plus chargées</h3>
            <ul>
              <li><strong>Rapport du tableur</strong> : le tableau d’erreurs dans la bannière ou sous elle ; un titre qui sert de dépliant ou un lien « Voir les erreurs ».</li>
              <li><strong>Signalement</strong> : cacher et supprimer dans la bannière ou seulement sur la page de modération ; la ligne sur le DOI ; plusieurs signalements.</li>
              <li><strong>Visibilité verrouillée par un DOI</strong> : montrer l’action désactivée, ou seulement l’état et la raison.</li>
              <li><strong>DOI</strong> : le verrou expliqué dans trois bannières de la même page ; un lien et un badge dans le titre.</li>
              <li><strong>Provenance</strong> : la phrase sur la qualité des métadonnées ; les liens vers d’autres sites dans une bannière ou dans les informations du jeu de données.</li>
              <li><strong>cartes.gouv.fr</strong> : « non connecté » en orange ou en gris ; une bannière quand on est connecté.</li>
            </ul>
            <p class="text-sm mt-3">
              Le détail, avec chaque état : <a href="#chargees">les bannières les plus chargées</a>.
            </p>
          </div>
          <div>
            <h3>Les textes</h3>
            <ul>
              <li><strong>Moissonneur en attente de validation</strong> : le texte (« dites-le-nous avec le formulaire de contact ») répète le bouton « Demander la validation ».</li>
              <li><strong>Réponse de la page support</strong> : le bouton vers la suite est devenu un lien, pour suivre la forme d’un message.</li>
              <li><strong>Recommandation externe et annonce du site</strong> : elles ont perdu leur style éditorial (grand titre, bleu plein) pour devenir des bannières primary.</li>
            </ul>
          </div>
          <div>
            <h3>Pour plus tard</h3>
            <ul>
              <li>Découper les bannières en composants distincts (note, fieldset avec action, échec de chargement, bandeau, confirmation destructive, message de champ, état vide).</li>
              <li>Revoir les avertissements sous les champs avec les formulaires.</li>
              <li>Une seule façon de copier une valeur (le DOI, le token).</li>
              <li>Une action « Réessayer » sur les échecs de chargement.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AppLink, Badge, BannerAction, BrandedButton, CopyButton, MarkdownViewer, SimpleBanner, TranslationT } from '@datagouv/components-next'
import { RiArrowDownSLine, RiArrowUpSLine, RiEyeLine, RiEyeOffLine, RiFingerprintLine, RiInformationLine, RiSendPlaneLine, RiShieldCheckLine, RiTimeLine } from '@remixicon/vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'

const simpleTypes = ['neutral', 'primary', 'success', 'warning', 'danger', 'pink'] as const

const summary = [
  { id: 'apercu', label: 'Aperçu' },
  { id: 'usage', label: 'Quand utiliser quoi' },
  { id: 'options', label: 'Options' },
  { id: 'liens', label: 'Liens' },
  { id: 'information', label: 'Information' },
  { id: 'colonne-jdd', label: 'Colonne jeu de données' },
  { id: 'warning', label: 'warning' },
  { id: 'success', label: 'success' },
  { id: 'danger', label: 'danger' },
  { id: 'contenus-structures', label: 'Cas particuliers' },
  { id: 'banner-action', label: 'BannerAction' },
  { id: 'chargees', label: 'Les plus chargées' },
  { id: 'bonnes-pratiques', label: 'Bonnes pratiques' },
  { id: 'a-trancher', label: 'À trancher' },
]

const supportAnswer = `Pour publier des données, créez d’abord un compte, puis rejoignez ou créez votre organisation.

Vous pourrez ensuite publier un jeu de données depuis votre espace d’administration.`

const openProperties = ref(false)
const newExplorer = ref(true)
const tabularOpen = ref(true)
</script>

<style scoped>
.heavy {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: calc(var(--spacing) * 3);
}
.heavy__title {
  margin: 0;
  font-size: var(--text-lg);
}
.heavy__states {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: calc(var(--spacing) * 6);
  max-width: 56rem;
}
.heavy__state {
  margin: 0 0 calc(var(--spacing) * 2);
  color: var(--color-gray-medium);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.heavy__notes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  gap: calc(var(--spacing) * 6);
  font-size: var(--text-sm);
}
.heavy__notes h4 {
  margin: 0 0 var(--spacing);
  font-size: var(--text-sm);
}
.heavy__notes ul {
  margin: 0;
  padding-left: calc(var(--spacing) * 5);
}
.practice {
  display: grid;
  gap: calc(var(--spacing) * 3);
  max-width: 64rem;
}
.practice__title {
  margin: 0;
  font-size: var(--text-lg);
}
.practice__why {
  margin: 0;
  max-width: 48rem;
  font-size: var(--text-sm);
}
.practice__pair {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  align-items: start;
  gap: calc(var(--spacing) * 6);
}
.practice__do,
.practice__dont {
  margin: 0 0 calc(var(--spacing) * 2);
  padding-left: calc(var(--spacing) * 2);
  border-left: 3px solid var(--color-new-success);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.practice__dont {
  border-left-color: var(--color-new-error);
}
.practice__note {
  margin: calc(var(--spacing) * 2) 0 0;
  color: var(--color-gray-medium);
  font-size: var(--text-xs);
}
.open-questions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
  gap: calc(var(--spacing) * 6);
  max-width: 64rem;
}
.open-questions h3 {
  margin: 0 0 calc(var(--spacing) * 2);
  font-size: var(--text-lg);
}
.open-questions ul {
  margin: 0;
  padding-left: calc(var(--spacing) * 5);
  font-size: var(--text-sm);
}
.open-questions li + li {
  margin-top: calc(var(--spacing) * 2);
}
.example-source {
  margin: calc(var(--spacing) * 1.5) 0 0;
  color: var(--color-gray-medium);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
}
</style>
