<template>
  <div class="space-y-14">
    <DocSection
      id="formes"
      title="Deux formes"
      description="Un message est un texte simple, sans gras : une ou deux phrases, et un lien éventuel à la fin. Une action a un titre en gras, un texte et un seul bouton. Le gras et les deux lignes annoncent toujours une action."
      :code="codes.shapes"
    >
      <div class="space-y-4 max-w-3xl">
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
    </DocSection>

    <DocSection
      id="types"
      title="Types"
      description="Le type se choisit selon le sens, pas pour attirer l’œil. Les couleurs sont celles des tons de Badge ; neutral et pink sont sur fond blanc, pour alléger les bannières les plus fréquentes."
      :code="codes.types"
    >
      <div class="space-y-3 max-w-3xl">
        <div
          v-for="row in types"
          :key="row.type"
          class="type-row"
        >
          <code class="text-sm">{{ row.type }}</code>
          <SimpleBanner :type="row.type">
            {{ row.example }}
          </SimpleBanner>
        </div>
      </div>
      <div class="overflow-x-auto mt-6">
        <table class="text-sm border-collapse">
          <thead>
            <tr class="text-left text-gray-medium">
              <th class="font-normal pr-6 pb-1">
                Type
              </th>
              <th class="font-normal pb-1">
                Usage
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in types"
              :key="row.type"
              class="border-t border-gray-default"
            >
              <td class="pr-6 py-1 whitespace-nowrap">
                <code>{{ row.type }}</code>
              </td>
              <td class="py-1 min-w-56">
                {{ row.usage }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </DocSection>

    <DocSection
      id="message"
      title="Message"
      description="Une phrase qui dit la conséquence, à côté du champ, de la carte ou de la section qu’elle concerne. Un lien éventuel va à la fin. Une liste est introduite par une phrase qui finit par deux-points. Sous un champ de formulaire, appearance=&quot;outline&quot; enlève le fond."
      :code="codes.message"
    >
      <div class="space-y-4 max-w-3xl">
        <SimpleBanner type="neutral">
          Votre question porte sur autre chose que ce jeu de données ? <a href="#message">Visiter notre forum</a>.
        </SimpleBanner>
        <SimpleBanner
          type="danger"
          role="alert"
        >
          <p>Corrigez ces 2 points pour continuer :</p>
          <ul>
            <li>La colonne « date » contient des valeurs qui ne sont pas des dates.</li>
            <li>La colonne « siret » doit contenir 14 chiffres.</li>
          </ul>
        </SimpleBanner>
        <div class="max-w-md">
          <SimpleBanner
            type="warning"
            appearance="outline"
          >
            Il est recommandé d’avoir une description d’au moins 200 caractères.
          </SimpleBanner>
        </div>
      </div>
    </DocSection>

    <DocSection
      id="bandeau"
      title="Bandeau"
      description="variant=&quot;bar&quot; occupe toute la largeur de son conteneur, sans coins arrondis : pour un message qui concerne tout le site ou tout un aperçu. Son action, un lien, passe dans le slot #action."
      :code="codes.bar"
    >
      <div class="space-y-4">
        <SimpleBanner
          type="primary"
          variant="bar"
        >
          Aidez-nous à améliorer data.gouv.fr en répondant à notre <a href="#bandeau">enquête annuelle</a>.
        </SimpleBanner>
        <SimpleBanner
          type="warning"
          variant="bar"
        >
          Pour des raisons techniques, la création de nouveaux contenus est actuellement désactivée.
          <template #action>
            <a href="#bandeau">Contacter le support</a>
          </template>
        </SimpleBanner>
      </div>
    </DocSection>

    <DocSection
      id="action"
      title="Action"
      description="Un titre qui dit l’état ou l’action, un texte qui dit la conséquence, et un seul bouton : un secondary compact, teinté de la couleur de la bannière, sans icône. Une action secondaire devient un lien dans le texte."
      :code="codes.action"
    >
      <div class="space-y-4 max-w-3xl">
        <BannerAction
          type="neutral"
          :icon="RiEyeLine"
          title="Jeu de données public"
        >
          N’importe qui sur Internet peut voir ce jeu de données.
          <template #button>
            <BrandedButton>Passer en brouillon</BrandedButton>
          </template>
        </BannerAction>
        <BannerAction
          type="primary"
          title="Vous utilisez la nouvelle navigation dans les ressources"
        >
          Votre avis nous aide à l’améliorer : <a href="#action">donner votre avis</a>.
          <template #button>
            <BrandedButton>Revenir à l’ancienne navigation</BrandedButton>
          </template>
        </BannerAction>
        <BannerAction
          type="danger"
          title="Supprimer le jeu de données"
        >
          Cette action est définitive.
          <template #button>
            <BrandedButton>Supprimer</BrandedButton>
          </template>
        </BannerAction>
      </div>
    </DocSection>

    <DocSection
      id="desactive"
      title="Désactivé"
      description="disabled quand l’action n’est pas possible pour l’instant : la bannière passe en gris et désactive son bouton. Le texte dit pourquoi. Quand l’action ne sera jamais possible, ne pas la montrer : un message suffit."
      :code="codes.disabled"
    >
      <div class="max-w-3xl">
        <BannerAction
          type="neutral"
          :icon="RiFingerprintLine"
          title="Créer un DOI"
          disabled
        >
          Ce jeu de données doit être public pour recevoir un DOI.
          <template #button>
            <BrandedButton>Créer un DOI</BrandedButton>
          </template>
        </BannerAction>
      </div>
    </DocSection>

    <DocSection
      id="responsive"
      title="Responsive"
      description="Pas de taille à choisir : toutes les bannières ont les mêmes marges, le même texte (14 px) et la même icône, et s’adaptent à la largeur de leur conteneur, pas à celle de l’écran. Au-dessous de 560 px, l’action passe sous le texte et le bouton prend toute la largeur ; au-dessous de 420 px, les marges se resserrent. actions-below met le bouton dessous quelle que soit la place, pour un texte long ou un tableau."
      :code="codes.responsive"
    >
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[34rem]">
          <BannerAction
            type="warning"
            title="Archiver le jeu de données"
          >
            Archiver retire le jeu de données des résultats de recherche.
            <template #button>
              <BrandedButton>Archiver</BrandedButton>
            </template>
          </BannerAction>
        </div>
        <div class="w-full max-w-[20rem]">
          <BannerAction
            type="warning"
            title="Archiver le jeu de données"
          >
            Archiver retire le jeu de données des résultats de recherche.
            <template #button>
              <BrandedButton>Archiver</BrandedButton>
            </template>
          </BannerAction>
        </div>
        <div class="w-full max-w-[34rem]">
          <BannerAction
            type="warning"
            title="2 colonnes ne sont pas reconnues"
            actions-below
          >
            « date_maj » et « commentaire » ne font pas partie du schéma : elles ne seront pas conservées.
            <template #button>
              <BrandedButton>Changer de schéma</BrandedButton>
            </template>
          </BannerAction>
        </div>
      </div>
    </DocSection>

    <DocSection
      id="icones"
      title="Icônes"
      description="L’icône est celle du type. Une icône propre seulement quand elle dit ce que le type ne peut pas dire, et sur une bannière neutral ou primary : ailleurs, l’icône du type dit le ton même sans la couleur. Seule exception, l’avion en papier du transfert. icon=null pour un panneau qui n’est pas un message."
      :code="codes.icons"
    >
      <div class="grid gap-3 sm:grid-cols-2 max-w-4xl">
        <SimpleBanner type="pink">
          Ces données ne sont accessibles que sur habilitation.
        </SimpleBanner>
        <SimpleBanner
          type="neutral"
          :icon="RiEyeOffLine"
        >
          Ce jeu de données est en brouillon.
        </SimpleBanner>
        <SimpleBanner
          type="neutral"
          :icon="RiFingerprintLine"
        >
          Ce jeu de données a un DOI.
        </SimpleBanner>
        <SimpleBanner
          type="primary"
          :icon="RiShieldCheckLine"
        >
          Protégez votre compte avec un code en plus de votre mot de passe.
        </SimpleBanner>
        <SimpleBanner
          type="primary"
          :icon="RiTimeLine"
        >
          Votre moissonneur attend sa validation.
        </SimpleBanner>
        <SimpleBanner
          type="warning"
          :icon="RiSendPlaneLine"
        >
          Le transfert de ce jeu de données est définitif.
        </SimpleBanner>
      </div>
    </DocSection>

    <DocSection
      id="liens"
      title="Liens"
      description="Un lien garde la couleur du texte et se distingue par sa graisse et un soulignement plus clair, qui fonce au survol. Il s’ouvre dans l’onglet courant, et son texte ne contient pas le point final. Un lien dans un titre garde le gras du titre."
      :code="codes.links"
    >
      <div class="space-y-3 max-w-3xl">
        <SimpleBanner
          v-for="type in ['neutral', 'warning', 'danger'] as const"
          :key="type"
          :type
        >
          Ce jeu de données provient d’un portail externe. <a href="#liens">Voir la source originale</a>.
        </SimpleBanner>
      </div>
    </DocSection>

    <DocSection
      id="accessibilite"
      title="Accessibilité"
      description="Une erreur affichée après une action prend role=&quot;alert&quot;, une confirmation qui apparaît sans changer de page role=&quot;status&quot; : elles sont annoncées par les lecteurs d’écran. Les icônes sont décoratives (aria-hidden). Une bannière désactivée porte aria-disabled et désactive son bouton."
      :code="codes.a11y"
    >
      <div class="space-y-3 max-w-3xl">
        <SimpleBanner
          type="danger"
          role="alert"
        >
          Adresse e-mail ou mot de passe invalide.
        </SimpleBanner>
        <SimpleBanner
          type="success"
          role="status"
        >
          Nous vous avons envoyé un e-mail pour confirmer votre adresse.
        </SimpleBanner>
      </div>
    </DocSection>

    <section
      id="quand-utiliser"
      class="scroll-mt-4"
    >
      <h2 class="text-xl font-bold mb-4">
        <a
          href="#quand-utiliser"
          class="bg-none text-inherit no-underline hover:underline"
        >Quand utiliser quoi</a>
      </h2>
      <div class="overflow-x-auto">
        <table class="text-sm border-collapse max-w-3xl">
          <tbody>
            <tr
              v-for="row in usage"
              :key="row.need"
              class="border-t border-gray-default"
            >
              <td class="pr-6 py-2 min-w-56">
                {{ row.need }}
              </td>
              <td class="py-2 min-w-56">
                {{ row.what }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section
      id="bonnes-pratiques"
      class="scroll-mt-4"
    >
      <h2 class="text-xl font-bold mb-4">
        <a
          href="#bonnes-pratiques"
          class="bg-none text-inherit no-underline hover:underline"
        >Bonnes pratiques</a>
      </h2>
      <ul class="space-y-3 text-sm max-w-3xl list-disc pl-5">
        <li
          v-for="(practice, index) in practices"
          :key="index"
        >
          {{ practice }}
        </li>
      </ul>
    </section>

    <slot />
  </div>
</template>

<script setup lang="ts">
import { BannerAction, BrandedButton, SimpleBanner } from '@datagouv/components-next'
import { RiEyeLine, RiEyeOffLine, RiFingerprintLine, RiSendPlaneLine, RiShieldCheckLine, RiTimeLine } from '@remixicon/vue'
import DocSection from '~/design-system/DocSection.vue'

const types = [
  { type: 'neutral', example: 'Sur data.gouv.fr, un jeu de données est un ensemble de fichiers.', usage: 'Une information : aide contextuelle, droits insuffisants, état d’un contenu. Le type le plus fréquent.' },
  { type: 'primary', example: 'Aidez-nous à améliorer data.gouv.fr en répondant à notre enquête annuelle.', usage: 'Une invitation à faire quelque chose d’utile, sans urgence : sécuriser son compte, personnaliser sa page, donner son avis.' },
  { type: 'success', example: 'Votre jeu de données a été créé ! Vous pouvez maintenant le publier.', usage: 'Une réussite : fin d’un parcours, e-mail envoyé.' },
  { type: 'warning', example: 'Ce jeu de données a été publié sous la responsabilité de son auteur.', usage: 'Une conséquence à prendre en compte : archivage, restauration, transfert, contenu sous la responsabilité d’un tiers.' },
  { type: 'danger', example: 'La génération des mots-clés a échoué. Réessayez ou signalez le problème.', usage: 'Un problème à corriger : erreur de formulaire, échec d’une action, suppression.' },
  { type: 'pink', example: 'Ces données ne sont accessibles que sur habilitation.', usage: 'L’accès restreint, et rien d’autre.' },
] as const

const usage = [
  { need: 'Un message dans le contenu, à côté de ce qu’il concerne', what: 'SimpleBanner : un texte simple' },
  { need: 'Un message suivi d’une action', what: 'BannerAction : un titre, un texte et un bouton' },
  { need: 'Un message pour tout le site ou tout un aperçu', what: 'SimpleBanner variant="bar"' },
  { need: 'Une confirmation passagère (« Enregistré »)', what: 'Un toast' },
  { need: 'La confirmation d’une action destructive', what: 'Une modale' },
]

const practices = [
  'Placer la bannière à côté du champ, de la carte ou de la section qu’elle concerne. Un sujet, une bannière : trois bannières empilées signalent un problème d’organisation de la page, pas de rédaction.',
  'Choisir le type selon le sens : neutral pour une information, primary pour une invitation, success pour une réussite, warning pour une conséquence, danger pour un problème à corriger. pink est réservé à l’accès restreint.',
  'Écrire une phrase à la voix active qui dit la conséquence (« Changer la licence modifie les conditions de réutilisation »), sans formule de précaution (« Attention », « Merci de », « Veuillez ») ni excuse.',
  'Un message n’a ni titre ni libellé en gras. Une action a toujours un titre, qui dit l’état (« Jeu de données public ») ou l’action (« Archiver le jeu de données »), et le texte suit l’état.',
  'Une seule action par bannière. Le libellé du bouton tient en un à trois mots et ne répète pas le titre (« Configurer » sous « Authentification deux facteurs »). Pas d’icône dans le bouton.',
  'Pas de bouton de fermeture : la bannière reste tant que la situation dure et disparaît quand elle change.',
  'Une idée par paragraphe, espacés de 8 px ; des phrases liées restent dans le même paragraphe. Pas de gras dans le texte.',
  'Ponctuation : une phrase finit par un point, un titre court n’en a pas ; espace insécable avant « : », « ? » et « ! » ; apostrophe droite.',
  'Mêmes mots d’une page à l’autre : article défini dans les titres (« Supprimer la réutilisation »), « définitive » pour une action irréversible, dans la bannière comme dans sa modale (« Êtes-vous sûr de vouloir… ? »).',
  'Ne pas forcer de taille ni de marge interne : pas de classe de taille de texte, pas de w-full. Pour placer la bannière : mb-4 avant le contenu, mt-2 sous un champ, mt-4 entre deux bannières d’action, my-4 entre deux blocs.',
  'Une erreur affichée après une action prend role="alert", une confirmation qui apparaît sans changer de page role="status".',
]

const codes = {
  shapes: `<SimpleBanner type="neutral">
  Vous êtes en lecture seule. Demandez à un administrateur…
</SimpleBanner>

<BannerAction type="warning" title="Archiver le jeu de données">
  Archiver retire le jeu de données des résultats de recherche…
  <template #button>
    <BrandedButton>Archiver</BrandedButton>
  </template>
</BannerAction>`,
  types: `<SimpleBanner type="neutral">…</SimpleBanner>
<SimpleBanner type="primary">…</SimpleBanner>
<SimpleBanner type="success">…</SimpleBanner>
<SimpleBanner type="warning">…</SimpleBanner>
<SimpleBanner type="danger">…</SimpleBanner>
<SimpleBanner type="pink">…</SimpleBanner>`,
  message: `<SimpleBanner type="neutral">
  Votre question porte sur autre chose ? <a href="/forum">Visiter notre forum</a>.
</SimpleBanner>

<SimpleBanner type="danger" role="alert">
  <p>Corrigez ces 2 points pour continuer :</p>
  <ul><li>…</li><li>…</li></ul>
</SimpleBanner>

<SimpleBanner type="warning" appearance="outline">…</SimpleBanner>`,
  bar: `<SimpleBanner type="warning" variant="bar">
  Pour des raisons techniques, la création de nouveaux contenus est désactivée.
  <template #action>
    <a :href="supportUrl">Contacter le support</a>
  </template>
</SimpleBanner>`,
  action: `<BannerAction type="neutral" :icon="RiEyeLine" title="Jeu de données public">
  N'importe qui sur Internet peut voir ce jeu de données.
  <template #button>
    <BrandedButton @click="switchPrivate">Passer en brouillon</BrandedButton>
  </template>
</BannerAction>`,
  disabled: `<BannerAction type="neutral" title="Créer un DOI" disabled>
  Ce jeu de données doit être public pour recevoir un DOI.
  <template #button>
    <BrandedButton>Créer un DOI</BrandedButton>
  </template>
</BannerAction>`,
  responsive: `<BannerAction type="warning" title="2 colonnes ne sont pas reconnues" actions-below>
  …
  <template #button>
    <BrandedButton>Changer de schéma</BrandedButton>
  </template>
</BannerAction>`,
  icons: `<SimpleBanner type="pink">…</SimpleBanner>              <!-- cadenas par défaut -->
<SimpleBanner type="neutral" :icon="RiEyeOffLine">…</SimpleBanner>
<SimpleBanner type="neutral" :icon="null">…</SimpleBanner>  <!-- pas un message -->`,
  links: `<SimpleBanner type="neutral">
  Ce jeu de données provient d'un portail externe. <a :href="url">Voir la source originale</a>.
</SimpleBanner>`,
  a11y: `<SimpleBanner type="danger" role="alert">{{ error }}</SimpleBanner>
<SimpleBanner type="success" role="status">Nous vous avons envoyé un e-mail…</SimpleBanner>`,
}
</script>

<style scoped>
.type-row {
  display: grid;
  grid-template-columns: 5rem minmax(0, 1fr);
  align-items: center;
  gap: calc(var(--spacing) * 4);
}
@media (max-width: 30rem) {
  .type-row {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--spacing);
  }
}
</style>
