import { toast } from '@datagouv/components-next'
import { getApiErrorMessage } from '~/utils/api'
import { apiAuthOptions } from '~/utils/auth'

export default defineNuxtPlugin({
  async setup(nuxtApp) {
    const config = useRuntimeConfig()
    const cookie = useRequestHeader('cookie')
    const route = useRoute()
    const freshAfterWrite = useCookie<boolean>(config.public.freshAfterWriteCookieName, {
      maxAge: config.public.freshAfterWriteSeconds,
      sameSite: 'lax',
      // Rewrite the cookie even when the value is unchanged, to push its expiry back
      // on every write.
      refresh: true,
    })

    const makeApi = (apiOptions: { sendJson: boolean, showErrorPage: boolean }) => {
      return $fetch.create({
        baseURL: config.public.apiBase,
        async onRequest({ options }) {
          if (apiOptions.sendJson) {
            options.headers.set('Content-Type', 'application/json')
          }
          options.headers.set('Accept', 'application/json')
          const auth = apiAuthOptions(config.public.devApiKey)
          for (const [name, value] of Object.entries(auth.headers)) {
            options.headers.set(name, value)
          }
          if (auth.credentials) {
            options.credentials = auth.credentials
          }
          if (cookie) {
            options.headers.set('Cookie', cookie)
          }
          const { locale } = await nuxtApp.runWithContext(() => useTranslation())
          options.query ??= {}
          options.query['lang'] = locale
        },
        onResponse({ response, options }) {
          // Only content writes go through `/api/`: the security views (login, logout,
          // register…) change no rendered page, and the session they open or close
          // already changes the nginx cache key.
          if (response.ok && options.method && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(options.method) && new URL(response.url).pathname.startsWith('/api/')) {
            freshAfterWrite.value = true
          }
        },
        async onResponseError({ request, response, options }) {
          const { t } = await nuxtApp.runWithContext(() => useTranslation())
          if (response.status === 404) {
            if (apiOptions.showErrorPage) {
              await nuxtApp.runWithContext(() => showError({ statusCode: 404, statusMessage: 'Page Not Found' }))
            }
            else {
              // We don't want to show the toast for default 404 Flask response
              return
            }
          }

          if (response.status === 410 && apiOptions.showErrorPage) {
            await nuxtApp.runWithContext(() => showError({ statusCode: 410, statusMessage: 'Gone' }))
            return
          }

          if (response.status === 401) {
            const reauthRequired = response._data?.response && typeof response._data.response === 'object' && response._data.response?.reauth_required === true
            const path = reauthRequired ? '/verify' : '/login'

            // Coming from the very page we would send the user to, the 401 is the expected
            // answer to wrong credentials rather than a sign they must authenticate.
            // Redirecting would nest `next` into itself on every attempt
            // (/login?next=/login?next=…) and lose the actual destination.
            // Replacing the current entry keeps the back button from returning to a page
            // that asks udata again, and gets sent straight back here.
            if (route.path !== path) {
              await nuxtApp.runWithContext(() => navigateTo({ path, query: { next: route.fullPath } }, { replace: true }))
            }
          }

          if (response.status === 424 && typeof request === 'string' && request.includes('/geopf/')) {
            // Means "not connected": callers handle this themselves (prompt to reconnect).
            return
          }

          if (response.status === 429) {
            toast.error(t('Erreur API 429 : trop de requêtes. Veuillez réessayer plus tard.'))
            return
          }

          if (response.status === 403) {
            toast.error(t('Erreur API 403 : accès interdit.'))
            return
          }

          const message = getApiErrorMessage(response._data)

          if (options?.method && ['POST', 'PUT', 'PATCH'].includes(options.method) && response.status === 400) {
            toast.error(t(`Le formulaire contient des erreurs. ${message}`))
            return
          }

          if (message) {
            toast.error(message)
          }
          else {
            toast.error(t(`L'API a retourné une erreur inattendue`))
          }
        },
      })
    }

    // Expose to useNuxtApp().$api
    return {
      provide: {
        api: makeApi({ sendJson: true, showErrorPage: false }),
        fileApi: makeApi({ sendJson: false, showErrorPage: false }),
        apiWithErrorPage: makeApi({ sendJson: true, showErrorPage: true }),
      },
    }
  },
})
