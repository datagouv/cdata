const PRIMARY_LANGUAGE_SUBTAG_REGEX = /^[a-z]{2,3}$/

const DEFAULT_LANGUAGES: readonly string[] = Object.freeze(['fr'])

let displayedLanguages = DEFAULT_LANGUAGES

// `Intl` throws on a malformed tag: validating the declared list keeps every detected locale valid.
export function setDisplayedLanguages(languages?: string[]) {
  if (languages === undefined) {
    displayedLanguages = DEFAULT_LANGUAGES
    return
  }
  const isValid = Array.isArray(languages)
    && languages.length > 0
    && languages.every(language => typeof language === 'string' && PRIMARY_LANGUAGE_SUBTAG_REGEX.test(language.toLowerCase()))
  if (!isValid) {
    throw new Error(`Invalid \`languages\`: expected a non-empty list of primary language subtags (e.g. ['fr', 'en']), got ${JSON.stringify(languages)}`)
  }
  displayedLanguages = Object.freeze(languages.map(language => language.toLowerCase()))
}

export function getDisplayedLanguages(): readonly string[] {
  return displayedLanguages
}
