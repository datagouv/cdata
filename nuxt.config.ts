import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import toml from './rollup-plugin-smol-toml'

const isFrenchGovernment = true

// The `local` provider of @nuxt/fonts picks a file by its name among every public asset
// directory, the build output included, where the DSFR ships Marianne and Spectral files of
// its own (`Marianne-Light`…): which one it picks then depends on the order of the
// directories. Listing the files of `public/fonts` leaves it no choice.
function publicFontFaces(name: string, weights: Array<number>, italicWeights: Array<number>) {
  return weights.flatMap(weight => [
    { style: 'normal' as const, suffix: '' },
    ...(italicWeights.includes(weight) ? [{ style: 'italic' as const, suffix: '-Italic' }] : []),
  ].map(({ style, suffix }) => ({
    name,
    provider: 'none' as const,
    weight,
    style,
    global: true,
    src: [
      { url: `/fonts/${name}-${weight}${suffix}.woff2`, format: 'woff2' },
      { url: `/fonts/${name}-${weight}${suffix}.woff`, format: 'woff' },
    ],
  })))
}
// const swrDuration = process.env.NUXT_TEMPLATE_CACHE_DURATION ? parseInt(process.env.NUXT_TEMPLATE_CACHE_DURATION) : 60
// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({

  modules: [
    '@nuxt/eslint',
    '@nuxt/scripts',
    '@sentry/nuxt/module',
    '@nuxtjs/sitemap',
    '@nuxt/fonts',
    'nuxt-og-image',
  ],

  plugins: [
    '~/plugins/logger.ts',
  ],
  devtools: { enabled: true, componentInspector: false },

  app: {
    // Build assets (`/_nuxt/`) and public files are served from a CDN/S3 bucket in production.
    // Empty by default and overridden at runtime via the `NUXT_APP_CDN_URL` env var, so the very
    // same build runs with or without the CDN (e.g. E2E tests start the server without it).
    cdnURL: '',
    head: {
      bodyAttrs: {
        class: 'datagouv-components font-marianne',
      },
      link: [
        { rel: 'shortcut icon', href: '/nuxt_images/favicon.svg', type: 'image/svg+xml' },
      ],
    },
  },
  css: ['~/assets/css/main.css'],

  site: {
    url: 'https://www.data.gouv.fr',
    name: 'data.gouv.fr',
    trailingSlash: false,
  },

  appConfig: {
    isFrenchGovernment,
    commitId: process.env.NUXT_APP_COMMIT_ID || 'unknown',
  },

  runtimeConfig: {
    // Names of the udata cookies that can carry an authenticated session. When the
    // incoming request has none of them, the visitor is anonymous and `/api/1/me`
    // can only answer 401, so we skip the call. Both names are configurable in
    // udata (`SESSION_COOKIE_NAME`, `REMEMBER_COOKIE_NAME`) and must be kept in
    // sync here.
    sessionCookieName: 'session',
    rememberCookieName: 'remember_token',
    crispIdentifier: '',
    crispKey: '',
    crispWebsiteId: '',
    albertApiBaseUrl: 'https://albert.api.etalab.gouv.fr/',
    albertApiKey: '',
    // Content Security Policy of the pages (plugins/content-security-policy.server.ts):
    // `disabled`, `report-only` (the browser reports the violations without blocking
    // anything) or `enforce`. Set through NUXT_CONTENT_SECURITY_POLICY, read at startup.
    contentSecurityPolicy: 'disabled',
    public: {
      isProduction: true,
      trustedDomains: ['data.gouv.fr'], // Hostnames allowed in Access-Control-Allow-Origin for resource preview CORS checks (includes subdomains)
      banner: undefined,

      title: 'data.gouv.fr',
      description: 'Plateforme des données publiques françaises : télécharger, partager et réutiliser les données de l\'État et des collectivités',
      apiBase: 'http://dev.local:7000',
      // Shows the chart assistant: enable it only where udata has AI_BASE_URL set.
      assistantEnabled: false,
      chartsApiBase: 'http://dev.local:7000',
      metricsApi: 'https://metric-api.data.gouv.fr',
      metricsSince: '2022-07-01',
      devApiKey: undefined,
      // After a successful write to the API, this cookie is set for this many seconds.
      // The nginx in front of cdata bypasses its cache while it is present, so the
      // author sees their change on reload instead of their cached page. The name must
      // match the nginx `proxy_cache_bypass` cookie and the duration its
      // `proxy_cache_valid`.
      freshAfterWriteCookieName: 'cdata_fresh',
      freshAfterWriteSeconds: 600,
      staticUrl: 'https://static.data.gouv.fr/static/',
      maxJsonPreviewCharSize: 1000000, // (~1MB)
      maxPdfPreviewByteSize: 10000000, // (10 MB)
      maxImagePreviewByteSize: 10000000, // (10 MB)
      maxXmlPreviewCharSize: 100000, // (~100KB)
      schemaValidataUrl: 'https://validata.fr',
      tabularApiUrl: 'https://tabular-api.data.gouv.fr',
      tabularApiDataserviceId: undefined,
      tabularApiPreviewResourcesId: undefined,
      tabularApiPreviewStatsId: undefined,
      cadaResourceId: undefined,
      cadaDatasetUrl: 'https://www.data.gouv.fr/datasets/avis-et-conseils-de-la-cada',

      qualityDescriptionLength: 100,
      searchDebounce: 300,
      searchSirenUrl: 'https://recherche-entreprises.api.gouv.fr/search',
      csvDatasetId: undefined,

      // Without www/demo/dev
      baseDomain: 'data.gouv.fr',

      demoServer: {
        url: 'https://demo.data.gouv.fr',
        name: 'demo.data.gouv.fr',
      },
      schemaPublishingUrl: 'https://publier.etalab.studio/fr',
      enableStructuredDatasetForm: true,
      schemasSite: {
        url: 'https://schema.data.gouv.fr/',
        name: 'schema.data.gouv.fr',
      },
      apiDocExternalLink: 'https://guides.data.gouv.fr/api-de-data.gouv.fr/reference',
      guidesUrl: 'https://guides.data.gouv.fr/',
      guidesCreateAccount: 'https://guides.data.gouv.fr/compte-utilisateur/creer-un-compte-utilisateur',
      guidesHarvestingUrl: 'https://guides.data.gouv.fr/moissonnage',
      guidesLabelsUrl: undefined, // TODO: add guide when created
      guidesCommunityResources: 'https://guides.data.gouv.fr/jeux-de-donnees/ressource-communautaire',
      guidesAssistantMistakes: 'https://guides.data.gouv.fr/intelligence-artificielle/lassistant-dexploration-des-donnees-peut-faire-des-erreurs',
      supportUrl: 'https://support.data.gouv.fr/',
      catalogUrl: 'https://guides.data.gouv.fr/autres-ressources-utiles/catalogage-de-donnees-grist',

      // Feedback form for the new resource explorer. Empty by default (set via
      // NUXT_PUBLIC_EXPLORER_FEEDBACK_URL) — the banner's "Donner votre avis" link
      // only shows when it is set. The link is pre-filled with query params
      // (dataset_id, dataset_url, dataset_name, url_ressource, format_ressource,
      // navigateur_appareil), see utils/explorer-feedback.ts.
      explorerFeedbackUrl: '',

      // Grist document and table for /outils-ia (NUXT_PUBLIC_AI_CATALOG_GRIST_BASE_URL / NUXT_PUBLIC_AI_CATALOG_GRIST_TABLE).
      aiCatalogGristBaseUrl: '',
      aiCatalogGristTable: '',
      // Grist endpoint for the "Suivi des ouvertures" table on /suivi-de-publication/engagements-et-demandes.
      // Provided through NUXT_PUBLIC_OUVERTURES_GRIST_BASE_URL / NUXT_PUBLIC_OUVERTURES_GRIST_TABLE
      // (see .env) so the Grist document URL is not committed.
      ouverturesGristBaseUrl: '',
      ouverturesGristTable: '',
      // Grist endpoint for the "Hvd" table on /suivi-de-publication/donnees-de-forte-valeur.
      // Provided through NUXT_PUBLIC_HVD_GRIST_BASE_URL / NUXT_PUBLIC_HVD_GRIST_TABLE
      // (see .env) so the Grist document URL is not committed.
      hvdGristBaseUrl: '',
      hvdGristTable: '',
      ouverturesHvdUrl: '/suivi-de-publication/donnees-de-forte-valeur',

      guideDatasets: 'https://guides.data.gouv.fr/jeux-de-donnees',
      guideReuses: 'https://guides.data.gouv.fr/reutilisations',
      guideDataservices: 'https://guides.data.gouv.fr/api',
      reusesOnboardingUsecases: 'https://www.data.gouv.fr/pages/onboarding/liste_cas_usage/',
      dataservicesOnboarding: 'https://guides.data.gouv.fr/autres/outils-pour-les-administrations',

      homepagePublishDatasetOnboarding: '/producteurs',
      homepagePublishReuseOnboarding: '/reutilisateurs',
      homepageAboutUs: '/a-propos',
      homepageExplore: 'https://explore.data.gouv.fr',
      // Featured resources shown on the /explore page. Override via env var:
      // NUXT_PUBLIC_FEATURED_RESOURCE_IDS='["resource-id-1","resource-id-2"]'
      featuredResourceIds: [
        '1c5075ec-7ce1-49cb-ab89-94f507812daf', // Visas d'exploitations cinématographiques (CNC)
        'df2cbcb3-da0a-4265-a24e-c36f2c787db2', // Indices de position sociale dans les lycées
      ],
      homepageRightNow: {
        title: 'Données relatives aux Énergies',
        url: '/pages/donnees-energie',
      },
      homepageHeroImages: [
        'hero_1.png', 'hero_2.png', 'hero_3.png', 'hero_4.png', 'hero_5.png',
        'hero_6.png', 'hero_7.png', 'hero_8.png', 'hero_9.png', 'hero_10.png',
        'hero_11.png', 'hero_12.png', 'hero_13.png', 'hero_14.png', 'hero_15.png',
      ],

      proconnect: {
        homepage: 'https://agentconnect.gouv.fr/',
      },

      datasetPublishingGuideUrl: 'https://guides.data.gouv.fr/publier-des-donnees/guide-qualite/ameliorer-la-qualite-dun-jeu-de-donnees-en-continu/ameliorer-le-score-de-qualite-des-metadonnees',
      datasetQualityGuideUrl: 'https://guides.data.gouv.fr/guides/guide-qualite/ameliorer-la-qualite-dun-jeu-de-donnees-en-continu/ameliorer-le-score-de-qualite-des-metadonnees',
      datasetRestrictedGuideUrl: 'https://guides.data.gouv.fr/guides/guide-juridique/producteurs-de-donnees/quelles-sont-les-obligations',
      dataSearchFeedbackFormUrl: 'https://tally.so/r/mDKv1N',
      forumUrl: 'https://forum.data.gouv.fr/',
      generateDescriptionFeedbackUrl: 'https://tally.so/r/wbbRxo',
      generateTagsFeedbackUrl: 'https://tally.so/r/w80JNP',
      publishingDatasetFeedbackUrl: 'https://tally.so/r/nGo0yO',
      publishingDataserviceFeedbackUrl: 'https://tally.so/r/w2J7lL',
      publishingReuseFeedbackUrl: 'https://tally.so/r/mV98y6',
      publishingHarvesterFeedbackUrl: 'https://tally.so/r/3NMLOQ',
      reuseGuideUrl: 'https://guides.data.gouv.fr/reutilisations/publier-une-reutilisation',
      harvesterRequestValidationUrl: 'https://support.data.gouv.fr/help/datagouv/moissonnage#support-tree',
      harvesterPreviewMaxItems: 20, // Should be the same as `HARVEST_PREVIEW_MAX_ITEMS` in udata
      harvestEnableManualRun: false,
      harvestBackendsForHidingQuality: ['CSW-ISO-19139'],

      newsletterSubscriptionUrl: 'https://qvo970cr.sibpages.com/',

      maxNumberOfResourcesToUploadInParallel: 3,
      resourceFileUploadChunk: 20 * 1000 * 1000,
      maxSortableFiles: 50,

      geopfEnabled: false,

      maxNumberOfDatasetsForDataserviceUpdate: 200,

      captcheta: {
        enabled: true,
        style: 'captchaFR',
      },

      licenses: {
        'Autorités administratives': [
          { value: 'lov2', recommended: true, code: 'etalab-2.0' },
          { value: 'odc-odbl', description: 'License avec obligation de partage à l’identique', code: 'ODbL-1.0' },
          { value: 'notspecified', description: 'Le Code des relations entre le public et l’administration s’applique' },
        ],
        'Tous producteurs': [
          { value: 'lov2', recommended: true },
          { value: 'cc-by', code: 'CC-BY' },
          { value: 'cc-by-sa', code: 'CC-BY-SA' },
          { value: 'cc-zero', code: 'CC0-1.0' },
          { value: 'fr-lo', code: 'etalab-2.0' },
          { value: 'odc-by', code: 'ODC-By-1.0' },
          { value: 'odc-odbl', code: 'ODbL-1.0' },
          { value: 'odc-pddl', code: 'PDDL-1.0' },
          { value: 'other-at' },
          { value: 'other-open' },
          { value: 'other-pd' },
          { value: 'notspecified' },
        ],
      },

      // Shown first in the update frequency selects, in this (temporal) order.
      // Every other frequency of the API vocabulary follows, in its own group.
      commonFrequencies: [
        'continuous',
        'daily',
        'weekly',
        'monthly',
        'quarterly',
        'annual',
        'punctual',
        'irregular',
      ],

      // A corresponding SVG at `datagouv-components/assets/labels` will be shown before the badge label
      datasetBadges: ['spd', 'inspire', 'hvd', 'sl', 'sr'],

      requireEmailConfirmation: true,

      readOnlyMode: false,

      allowDiscussionsInPosts: false,

      sentry: {
        dsn: '',
      },

      matomo: {
        // URL of your matomo host.
        host: undefined,
        // Matomo ID of your site. Check the Matomo backend for it
        siteId: 1,
        debug: false,
        dryRun: false,
      },
    },
  },

  // Git worktrees live there (`.claude` for Claude Code), whole checkouts with their
  // `node_modules`: watching them runs the dev server out of memory.
  ignore: ['.claude', '.worktrees'],

  routeRules: {
    '/nuxt-api/oembed': { cors: true },
    '/*/organizations/': { ssr: true },
    '/*/posts/': { ssr: true },
    '/*/posts/**': { ssr: true },
    '/*/admin/**': { ssr: true },
  },

  // Server sourcemaps disabled: Nuxt 4.4 OOMs the Nitro bundle when generating them
  // (>4GB heap usage). Our Sentry release workflow only uploads client sourcemaps
  // (.output/public/_nuxt) anyway, so this has no impact on observability today.
  sourcemap: { client: 'hidden', server: false },

  devServer: {
    port: 3000,
    // Bind to the IPv6/IPv4 "any" wildcard rather than resolving the 'dev.local'
    // hostname at listen-time: Node's dns.lookup() for a hostname follows live
    // OS network-state ordering (RFC 6724) since Node 17, so binding to only
    // whichever family the OS prefers *right now* silently flips between IPv4
    // and IPv6 across sleep/wake or network changes, breaking dev.local access.
    host: '::',
  },

  features: {
    inlineStyles: false,
  },

  compatibilityDate: '2024-04-03',

  nitro: {
    compressPublicAssets: true,
  },

  vite: {
    assetsInclude: ['**/*.md'],
    resolve: {
      dedupe: ['vue', 'vue-router'],
    },
    optimizeDeps: {
      // Some `@datagouv/components-next` dependencies aren't scanned by Vite dev server.
      // It must optimized them to be able to handle commonjs dependencies.
      // See https://vite.dev/guide/dep-pre-bundling.html#customizing-the-behavior
      include: [
        'debug', // CJS
        'extend', // CJS
        'highlight.js',
        'rehype-highlight',
        'unist-util-find', // CJS
        'unist-util-find-all-between', // CJS
        'vue',
        'vue-router',
        'maplibre-gl',
        'geopf-extensions-openlayers',
        'vue3-xml-viewer', // CJS
        'uqr',
        'pdfjs-dist/legacy/build/pdf.mjs',
        '@vue/devtools-core',
        '@vue/devtools-kit',
      ],
      // `@datagouv/components-next` shouldn't be optimize otherwise its vue instance is not the same
      // as the one used in udata-front-kit. This cause errors with the `provide` / `inject` functions
      // used for the components configuration.
      exclude: ['@datagouv/components-next'],
    },
    css: {
      preprocessorOptions: {
        scss: {
          // @ts-expect-error api option is valid for sass-embedded but not in Vite types
          api: 'modern-compiler',
        },
      },
    },
    plugins: [toml(), tailwindcss()],
    server: {
      allowedHosts: ['dev.local'],
      warmup: {
        clientFiles: [
          './pages/**/*.vue',
          './components/**/*.vue',
          './layouts/**/*.vue',
          './composables/**/*.ts',
        ],
      },
    },
  },

  typescript: {
    typeCheck: false,
  },

  hooks: {
    'pages:extend'(pages) {
      const searchRoute = pages.find(p => p.path === '/datasets/search')
      if (searchRoute) {
        pages.push(
          {
            name: 'dataservices-search',
            path: '/dataservices/search',
            file: resolve(__dirname, 'pages/datasets/search.vue'),
            meta: { key: 'search' },
          },
          {
            name: 'reuses-search',
            path: '/reuses/search',
            file: resolve(__dirname, 'pages/datasets/search.vue'),
            meta: { key: 'search' },
          },
        )

        // Replace the existing /organizations page with the unified search page
        const orgRoute = pages.find(p => p.path === '/organizations')
        if (orgRoute) {
          orgRoute.file = resolve(__dirname, 'pages/datasets/search.vue')
          orgRoute.meta = { ...orgRoute.meta, key: 'search' }
        }
      }
    },
  },
  eslint: {
    config: {
      stylistic: true,
    },
  },

  fonts: {
    // Since 1.0 a family without a `preload` option gets its first face preloaded: the
    // light weights, which most pages never display, so the browser fetches them for nothing.
    defaults: { preload: false },
    families: [
      ...isFrenchGovernment ? publicFontFaces('Marianne', [300, 400, 500, 700, 800], [300, 400, 500, 700]) : [],
      { name: 'Inconsolata', provider: 'google' as const, weights: [300], global: true },
      ...publicFontFaces('Spectral', [300, 400, 500, 700, 800], [300, 400, 500, 700, 800]),
      {
        name: 'URW Gothic',
        provider: 'none',
        weight: 600,
        global: true,
        src: [
          { url: '/fonts/URWGothic-SemiBold.woff2', format: 'woff2' },
          { url: '/fonts/URWGothic-SemiBold.woff', format: 'woff' },
        ],
      },
    ],
  },

  // The bundler plugin stamps a debug id into every chunk and the same id into the copies it
  // uploads, so Sentry pairs a frame with its map by identity instead of by release and URL.
  // It does that during `renderChunk`, which is the only moment it can: Nitro records each
  // asset's size and pre-compresses it at the end of the build, so anything rewriting
  // `.output/public` afterwards serves a truncated script and a stale `.br`.
  // The upload rides along and needs an auth token, which the CI only hands to `main` builds.
  sentry: {
    release: {
      // Has to match what the SDK reports at runtime (`appConfig.commitId`), otherwise the
      // plugin falls back to the full git sha and the two never line up.
      name: process.env.NUXT_APP_COMMIT_ID,
      deploy: process.env.GITHUB_REF_NAME ? { env: process.env.GITHUB_REF_NAME } : undefined,
    },
    telemetry: false,
    // Marks every chunk of our build so `thirdPartyErrorFilterIntegration` (sentry.client.config.ts)
    // can tell our frames from scripts the browser or its extensions inject into the page.
    applicationKey: 'cdata',
  },

  sitemap: {
    cacheMaxAgeSeconds: 3600, // 1 hour
    sitemaps: {
      static: {
        includeAppSources: true,
        exclude: ['/admin/**'],
      },
      pages: {
        sources: [
          '/nuxt-api/sitemaps/pages',
        ],
      },
    },

    // TODO: add /support pages
  },
})
