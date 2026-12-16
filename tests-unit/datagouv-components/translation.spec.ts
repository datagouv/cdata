import { createApp } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { datagouv } from '~/datagouv-components/src/main'
import { setDisplayedLanguages } from '~/datagouv-components/src/composables/displayedLanguages'
import { loadCurrentTranslations, useTranslation } from '~/datagouv-components/src/composables/useTranslation'

const withAcceptLanguage = (header: string | undefined, languages?: string[]) => {
  vi.unstubAllGlobals()
  setDisplayedLanguages(languages)
  vi.stubGlobal('useRequestHeader', (name: string) => name === 'accept-language' ? header : undefined)
  return useTranslation().locale
}

const inBrowser = (navigatorLanguage: string, languages?: string[]) => {
  vi.unstubAllGlobals()
  setDisplayedLanguages(languages)
  vi.stubGlobal('window', {})
  vi.stubGlobal('navigator', { language: navigatorLanguage })
  return useTranslation().locale
}

afterEach(() => {
  vi.unstubAllGlobals()
  setDisplayedLanguages(undefined)
})

describe('locale detection', () => {
  it('uses the first accepted language the interface can display', () => {
    expect(withAcceptLanguage('en-US,en;q=0.9', ['fr'])).toEqual('fr')
    expect(withAcceptLanguage('en-US,en;q=0.9,fr;q=0.8', ['fr'])).toEqual('fr')
    expect(withAcceptLanguage('en-US,en;q=0.9', ['fr', 'en'])).toEqual('en')
    expect(withAcceptLanguage('de,en;q=0.5', ['fr', 'en'])).toEqual('en')
    expect(withAcceptLanguage('DE-de,FR', ['fr', 'de'])).toEqual('de')
  })

  it('orders the accepted languages by weight, in header order for equal weights', () => {
    expect(withAcceptLanguage('fr;q=0.5,en;q=0.9', ['fr', 'en'])).toEqual('en')
    expect(withAcceptLanguage('en,fr', ['fr', 'en'])).toEqual('en')
    expect(withAcceptLanguage('fr,en', ['fr', 'en'])).toEqual('fr')
  })

  it('ignores the languages the client refuses with q=0', () => {
    expect(withAcceptLanguage('en;q=0,fr', ['fr', 'en'])).toEqual('fr')
    expect(withAcceptLanguage('en;q=0.000', ['fr', 'en'])).toEqual('fr')
    expect(withAcceptLanguage('en;Q=0,fr', ['fr', 'en'])).toEqual('fr')
    expect(withAcceptLanguage('fr;q=0,de;q=0.1', ['fr', 'de'])).toEqual('de')
  })

  it('falls back to the first displayed language when the header has no displayable language', () => {
    expect(withAcceptLanguage('de', ['fr'])).toEqual('fr')
    expect(withAcceptLanguage('de', ['en', 'fr'])).toEqual('en')
    expect(withAcceptLanguage('*', ['fr'])).toEqual('fr')
    expect(withAcceptLanguage('', ['fr'])).toEqual('fr')
    expect(withAcceptLanguage(undefined, ['fr'])).toEqual('fr')
  })

  it('falls back to the first displayed language on a header without a usable language', () => {
    // Regression: a malformed header reached `Intl`, which throws a RangeError and failed the SSR.
    expect(withAcceptLanguage('en_US', ['fr', 'en'])).toEqual('fr')
    expect(withAcceptLanguage(';q=0.9', ['fr', 'en'])).toEqual('fr')
    expect(withAcceptLanguage('1', ['fr', 'en'])).toEqual('fr')
    expect(withAcceptLanguage('en;q=abc', ['fr', 'en'])).toEqual('fr')
    expect(withAcceptLanguage('x'.repeat(5000), ['fr', 'en'])).toEqual('fr')
  })

  it('uses the browser language on the client only if the interface can display it', () => {
    expect(inBrowser('en-US', ['fr'])).toEqual('fr')
    expect(inBrowser('en-US', ['fr', 'en'])).toEqual('en')
    expect(inBrowser('de', ['en', 'fr'])).toEqual('en')
  })

  it('defaults to french when the plugin declares no languages', () => {
    expect(withAcceptLanguage('en-US,en;q=0.9')).toEqual('fr')
    expect(inBrowser('en-US')).toEqual('fr')
  })

  it('lowercases the declared languages', () => {
    expect(withAcceptLanguage('en-US', ['FR', 'En'])).toEqual('en')
  })

  it('rejects declared languages that are not primary language subtags', () => {
    for (const languages of [[], ['fr', 'en-US'], ['en_US'], ['*'], ['f'], ['french'], [''], ['fr', '1'], [1], [null], ['fr', undefined]] as unknown as string[][]) {
      expect(() => setDisplayedLanguages(languages)).toThrow(/Invalid `languages`/)
    }
  })

  it('throws from app.use when the plugin is installed with invalid languages', () => {
    const options = { name: 'test', baseUrl: 'http://localhost', apiBase: 'http://localhost/api', textClamp: {} }
    expect(() => createApp({}).use(datagouv, { ...options, languages: ['en-US'] })).toThrow(/Invalid `languages`/)
    expect(() => createApp({}).use(datagouv, { ...options, languages: [42 as unknown as string] })).toThrow(/Invalid `languages`/)
    expect(() => createApp({}).use(datagouv, { ...options, languages: ['fr', 'en'] })).not.toThrow()
  })

  it('keeps the previous languages when the declaration is rejected', () => {
    setDisplayedLanguages(['en'])
    expect(() => setDisplayedLanguages(['en-US'])).toThrow()
    vi.stubGlobal('useRequestHeader', () => 'fr,en')
    expect(useTranslation().locale).toEqual('en')
  })

  it('does not need a Vue component context', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(withAcceptLanguage('en', ['fr'])).toEqual('fr')
    expect(warn).not.toHaveBeenCalled()
  })

  it('always returns a locale every Intl formatter accepts', () => {
    for (const header of ['fr', 'en-US,en;q=0.9', 'en_US', '*', ';q=0.9', '1', '', undefined]) {
      const locale = withAcceptLanguage(header, ['fr', 'en'])
      expect(() => new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })).not.toThrow()
      expect(() => new Intl.DateTimeFormat(locale)).not.toThrow()
      expect(() => new Intl.NumberFormat(locale)).not.toThrow()
    }
  })
})

describe('translation file', () => {
  const inEnglish = async () => {
    withAcceptLanguage('en', ['fr', 'en'])
    await loadCurrentTranslations()
    return useTranslation().t
  }

  it('translates a key from the locale file', async () => {
    const t = await inEnglish()
    expect(t('Bonjour le monde')).toEqual('Hello world')
  })

  it('picks the plural form of the translated key', async () => {
    const t = await inEnglish()
    const key = 'Vous n\'avez pas de message | Vous avez un message | Vous avez {n} messages'
    expect(t(key, 0)).toEqual('You have no messages')
    expect(t(key, 1)).toEqual('You have one message')
    expect(t(key, 3)).toEqual('You have 3 messages')
  })

  it('interpolates the values in the translated key', async () => {
    const t = await inEnglish()
    expect(t('Bonjour {name}, bienvenue sur {site}', { name: 'Jean', site: 'data.gouv.fr' }))
      .toEqual('Hello Jean, welcome to data.gouv.fr')
  })
})
