<template>
  <div class="space-y-14">
    <DocSection
      id="principes"
      title="Principes"
      description="Ce que suivent toutes les pages d’erreur."
    >
      <ul class="text-sm space-y-2 max-w-3xl m-0">
        <li
          v-for="rule in rules"
          :key="rule"
        >
          {{ rule }}
        </li>
      </ul>
    </DocSection>

    <DocSection
      v-for="example in examples"
      :id="example.id"
      :key="example.id"
      :title="example.title"
      :description="example.description"
      :code="code(example)"
    >
      <div class="bg-white flex items-center justify-center px-4 md:px-8 py-10">
        <ErrorPageContent
          :status-code="example.statusCode"
          :event-id="example.eventId"
          :message="example.message"
          :logged-in="example.loggedIn ?? false"
        />
      </div>
    </DocSection>
  </div>
</template>

<script setup lang="ts">
import ErrorPageContent from '~/components/Errors/ErrorPageContent.vue'
import DocSection from '~/design-system/DocSection.vue'

type Example = {
  id: string
  title: string
  description: string
  statusCode?: number
  eventId?: string
  message?: string
  loggedIn?: boolean
}

const rules = [
  'Le titre de la page (h1 et onglet du navigateur) dit ce qui s’est passé ; le code HTTP n’est qu’une mention en dessous.',
  'Une phrase courte dit ce qui s’est passé ; les boutons disent quoi faire. Pas d’excuse, pas de « Veuillez » ni de « Merci de », comme dans les bannières.',
  'Chaque cas propose l’action qui le résout : se connecter après une 401 ou une 403 sans compte, réessayer après une erreur de notre côté, sinon revenir à l’accueil. Boutons à la taille par défaut, le premier en primary, les autres en secondary.',
  'Le code erreur ne s’affiche que pour les erreurs de notre côté, en valeur technique copiable. C’est l’identifiant Sentry quand l’erreur a été remontée dans le navigateur, sinon le message de l’erreur.',
]

const examples: Array<Example> = [
  { id: '404', title: '404 · Page non trouvée', description: 'Lien incorrect, page déplacée ou supprimée.', statusCode: 404 },
  { id: '410', title: '410 · Contenu supprimé', description: 'Contenu retiré par son producteur. Mêmes actions que la 404.', statusCode: 410 },
  { id: '403-anonyme', title: '403 · Sans être connecté', description: 'La page existe mais demande un compte : se connecter, puis revenir à la page.', statusCode: 403, loggedIn: false },
  { id: '403-connecte', title: '403 · Connecté sans droits', description: 'Le compte n’a pas les droits : c’est un administrateur de l’organisation qui peut les donner.', statusCode: 403, loggedIn: true },
  { id: '401', title: '401 · Session expirée', description: 'Se reconnecter ramène à la page demandée.', statusCode: 401 },
  { id: '429', title: '429 · Trop de requêtes', description: 'Limite de requêtes atteinte : attendre, puis réessayer. Pas de code, l’erreur n’est pas de notre côté.', statusCode: 429 },
  { id: '503', title: '503 · Service indisponible', description: 'Maintenance ou surcharge : réessayer plus tard, sans contacter le support.', statusCode: 503 },
  { id: '500', title: '500 · Erreur du serveur', description: 'Toute autre erreur 5xx. Réessayer d’abord, puis écrire au support avec le code.', statusCode: 500, eventId: '8f2a4c1e9b7d4e0fa3c6d5b2e1f09a87' },
  { id: '500-message', title: '500 · Sans identifiant Sentry', description: 'Erreur rendue par le serveur : le navigateur ne connaît pas l’identifiant Sentry, le message de l’erreur sert de code.', statusCode: 500, message: 'Request failed with status code 500 (GET /api/1/datasets/abc/)' },
  { id: 'inattendue', title: 'Erreur inattendue', description: 'Tout autre code (400…) ou une erreur sans code HTTP levée dans le navigateur.', eventId: '3b9e07d2c4a14f6e8d1a5c7b9e2f4a60' },
]

function code(example: Example) {
  const props = [
    example.statusCode ? `:status-code="${example.statusCode}"` : null,
    example.eventId ? `event-id="${example.eventId}"` : null,
    example.message ? `message="${example.message.replace(/"/g, '&quot;')}"` : null,
    example.loggedIn ? 'logged-in' : null,
  ].filter(Boolean)
  return `<ErrorPageContent${props.map(p => `\n  ${p}`).join('')}\n/>`
}
</script>
