import type { MaybeRefOrGetter } from 'vue'
import error403Svg from '~/public/nuxt_images/errors/403.svg'
import error404Svg from '~/public/nuxt_images/errors/404.svg'
import error410Svg from '~/public/nuxt_images/errors/410.svg'
import error500Svg from '~/public/nuxt_images/errors/500.svg'

// What the person can do next. `login` comes back to the page after logging in, `retry` reloads
// the page, `support` and `home` are links.
export type ErrorAction = 'login' | 'retry' | 'support' | 'home'

export type ErrorContent = {
  image: string
  title: string
  description: string
  // The first action is the primary button, the others secondary buttons.
  actions: Array<ErrorAction>
  // Show the error code to copy for the support: only for errors on our side.
  showCode: boolean
}

// Shared by error.vue (content and <title>) and /design/errors, so they cannot drift apart.
// Texts follow the writing rules of /design/banners: one short sentence that says what happened,
// the buttons say what to do; no apology, no "Veuillez" or "Merci de".
export function useErrorContent(statusCode: MaybeRefOrGetter<number | undefined>, loggedIn: MaybeRefOrGetter<boolean>) {
  const { t } = useTranslation()

  return computed<ErrorContent>(() => {
    const code = toValue(statusCode)
    switch (code) {
      case 404:
        return {
          image: error404Svg,
          title: t('Page non trouvée'),
          description: t('Cette page n’existe pas ou a été déplacée.'),
          actions: ['home'],
          showCode: false,
        }
      case 410:
        return {
          image: error410Svg,
          title: t('Contenu supprimé'),
          description: t('Son producteur a supprimé ce contenu.'),
          actions: ['home'],
          showCode: false,
        }
      case 401:
        return {
          image: error403Svg,
          title: t('Session expirée'),
          description: t('Votre session a expiré. Connectez-vous à nouveau pour continuer.'),
          actions: ['login'],
          showCode: false,
        }
      case 403:
        return toValue(loggedIn)
          ? {
              image: error403Svg,
              title: t('Accès interdit'),
              description: t('Votre compte n’a pas accès à cette page. Demandez l’accès à un administrateur de l’organisation qui la gère.'),
              actions: ['home'],
              showCode: false,
            }
          : {
              image: error403Svg,
              title: t('Connexion requise'),
              description: t('Cette page est réservée aux comptes qui y ont accès. Connectez-vous pour l’afficher.'),
              actions: ['login', 'home'],
              showCode: false,
            }
      case 429:
        return {
          image: error500Svg,
          title: t('Trop de requêtes'),
          description: t('Vous avez fait beaucoup de requêtes en peu de temps.'),
          actions: ['retry'],
          showCode: false,
        }
      case 503:
        return {
          image: error500Svg,
          title: t('Service indisponible'),
          description: t('{site} est momentanément indisponible.', { site: useRuntimeConfig().public.title }),
          actions: ['retry'],
          showCode: false,
        }
      default:
        if (code && code >= 500) {
          return {
            image: error500Svg,
            title: t('Erreur du serveur'),
            description: t('Le serveur n’a pas pu afficher cette page.'),
            actions: ['retry', 'support'],
            showCode: true,
          }
        }
        return {
          image: error500Svg,
          title: t('Erreur inattendue'),
          description: t('La page n’a pas pu s’afficher.'),
          actions: ['retry', 'support'],
          showCode: true,
        }
    }
  })
}
