<template>
  <div class="space-y-14">
    <DocSection
      id="tailles"
      title="Deux tailles"
      description="md (16 px) pour le texte principal d’une page : description d’un jeu de données, d’une API, d’une réutilisation, d’une organisation, articles. sm (14 px, par défaut) pour le texte secondaire : description d’une ressource, réponses de l’agent et du support. Les titres suivent le corps (2 ; 1,5 ; 1,25 ; 1 em), comme sur GitHub, et ne descendent jamais sous sa taille. Au survol d’un titre, un lien d’ancre apparaît à sa droite, comme sur GitHub."
      :code="codes.sizes"
    >
      <div class="grid gap-8 lg:grid-cols-2 items-start">
        <div
          v-for="size in sizes"
          :key="size"
          class="min-w-0"
        >
          <p class="text-xs uppercase text-gray-medium mb-3">
            size="{{ size }}"
          </p>
          <MarkdownViewer
            :id-prefix="`dataset-${size}`"
            :content="samples.dataset.content!"
            :size
          />
        </div>
      </div>
    </DocSection>

    <DocSection
      id="liens-et-texte"
      title="Texte, liens et listes"
      description="Texte noir, liens noirs soulignés qui passent au bleu au survol et au focus, comme dans les métadonnées (metadata-link). Code en ligne en Geist Mono, à la taille des valeurs techniques (text-technical)."
      :code="codes.text"
    >
      <div class="max-w-3xl">
        <MarkdownViewer
          id-prefix="text"
          :content="textSample"
          size="md"
        />
      </div>
    </DocSection>

    <DocSection
      id="code"
      title="Blocs de code"
      description="Le bloc de CodeBlock : en-tête avec le langage (« Code » s’il n’est pas précisé) et Copier, en 12 / 20. Avec un langage, le code est coloré avec la palette de data.gouv.fr, peu de couleurs comme dans Geist : texte noir, mots-clés en bleu France, chaînes et types en vert, fonctions en bordeaux, valeurs en bleu info. Sans langage, il reste gris. Au-delà de 20 lignes, le bloc est replié sur ses 15 premières, avec un bouton pour tout afficher. Un bloc sans langage passe à la ligne : c’est souvent du texte balisé par erreur. Un bloc qui défile prend le focus clavier."
      :code="codes.code"
    >
      <div class="max-w-3xl space-y-10">
        <MarkdownViewer
          id-prefix="highlight"
          :content="highlightSample"
          size="md"
        />
        <MarkdownViewer
          id-prefix="code"
          :content="samples.codeBlocks.content!"
          size="md"
        />
      </div>
    </DocSection>

    <DocSection
      id="tableaux"
      title="Tableaux"
      description="Le style des tableaux des réponses de l’agent : cadre arrondi, lignes intérieures, en-tête gris, sans zébrage, sans barre d’outils. Un cran sous le corps (12 / 18 en sm, 14 / 20 en md). Un tableau large défile dans son cadre, avec le même fondu à droite que dans les bannières, et prend le focus clavier."
      :code="codes.tables"
    >
      <div class="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] items-start">
        <MarkdownViewer
          class="min-w-0"
          id-prefix="table"
          :content="tableSample"
          size="md"
        />
        <MarkdownViewer
          class="min-w-0"
          id-prefix="wide-table"
          :content="wideTableSample"
        />
      </div>
    </DocSection>

    <DocSection
      id="images-et-notes"
      title="Images, légendes et notes"
      description="Une image reste dans la ligne : une icône ou des badges ne coupent pas la phrase. Seule dans son paragraphe et dotée d’un titre, elle reçoit ce titre en légende. Les notes de bas de page ([^1]) sont séparées par un filet, sous un titre « Notes », et leurs liens mènent bien à la note."
      :code="codes.images"
    >
      <div class="max-w-3xl">
        <MarkdownViewer
          id-prefix="images"
          :content="imageSample"
          size="md"
        />
      </div>
    </DocSection>

    <DocSection
      id="fond-colore"
      title="Sur fond coloré"
      description="Sur un fond foncé (sections colorées des articles en blocs), le conteneur redéfinit les trois couleurs du texte : texte, texte secondaire (citations, notes) et survol des liens. Les blocs de code et les tableaux gardent leur cadre blanc et leur texte foncé."
      :code="codes.dark"
    >
      <div class="max-w-3xl bg-new-primary p-8">
        <MarkdownViewer
          class="[--markdown-color:var(--color-white)] [--markdown-muted-color:rgb(255_255_255/0.8)] [--markdown-accent-color:var(--color-white)]"
          id-prefix="dark"
          :content="textSample + '\n\n' + tableSample"
          size="md"
        />
      </div>
    </DocSection>

    <DocSection
      id="contenu-genere"
      title="Contenu généré"
      description="Réponses de l’agent : taille sm dans une colonne étroite. Avec generated, les images sont remplacées par leur texte alternatif et les liens externes s’ouvrent dans un nouvel onglet, sans referrer."
      :code="codes.generated"
    >
      <div class="max-w-[380px] border border-gray-default p-4">
        <MarkdownViewer
          id-prefix="assistant"
          :content="samples.assistant.content!"
          generated
        />
      </div>
    </DocSection>

    <DocSection
      id="essai"
      title="Bac d’essai"
      description="Tous les contenus d’exemple, dont des descriptions réelles chargées depuis l’API, dans les deux tailles."
    >
      <div class="flex flex-wrap items-end gap-6 mb-6">
        <div class="fr-select-group !mb-0">
          <label
            class="fr-label"
            for="markdown-sample"
          >Contenu</label>
          <select
            id="markdown-sample"
            v-model="current"
            class="fr-select"
          >
            <option
              v-for="(sample, key) in samples"
              :key
              :value="key"
            >
              {{ sample.label }}
            </option>
          </select>
        </div>
        <div class="fr-select-group !mb-0">
          <label
            class="fr-label"
            for="markdown-size"
          >Taille</label>
          <select
            id="markdown-size"
            v-model="currentSize"
            class="fr-select"
          >
            <option
              v-for="size in sizes"
              :key="size"
              :value="size"
            >
              {{ size }}
            </option>
          </select>
        </div>
      </div>
      <div class="max-w-3xl">
        <SimpleBanner
          v-if="loadError"
          type="danger"
          role="alert"
        >
          Impossible de charger cet exemple.
        </SimpleBanner>
        <MarkdownViewer
          v-else
          id-prefix="playground"
          :content
          :size="currentSize"
        />
      </div>
    </DocSection>
  </div>
</template>

<script setup lang="ts">
import { MarkdownViewer, SimpleBanner } from '@datagouv/components-next'
import DocSection from './DocSection.vue'
import { markdownSamples as samples } from './markdownSamples'

const sizes = ['md', 'sm'] as const

const textSample = `Les données sont publiées par la [Direction générale des Finances publiques](https://www.data.gouv.fr/organizations/direction-generale-des-finances-publiques/), sous **Licence Ouverte**. L’identifiant du jeu est \`dvf-agregats-communes\`.

- Une ligne par commune et par année
- Les montants sont en euros
  - hors frais de notaire
  - hors ventes en l’état futur d’achèvement

> Les prix médians portent sur moins de 10 ventes dans 3 % des communes : à interpréter avec prudence.

1. Télécharger le fichier
2. Filtrer sur le code INSEE`

const highlightSample = `Lire le fichier en Python :

\`\`\`python
import pandas as pd

# Une ligne par commune et par année
df = pd.read_csv("dvf-communes.csv", sep=";", dtype={"code_insee": str})
print(df[df["annee"] == 2025].head(10))
\`\`\`

Agréger les ventes par commune :

\`\`\`sql
SELECT code_insee, COUNT(*) AS ventes, MEDIAN(prix_m2) AS prix_median
FROM mutations
WHERE annee = 2025 AND type_local = 'Appartement'
GROUP BY code_insee
ORDER BY ventes DESC;
\`\`\`

Script complet, replié au-delà de 20 lignes :

\`\`\`python
import pandas as pd
import requests

API = "https://www.data.gouv.fr/api/1"
DATASET = "dvf-agregats-communes"


def ressources(dataset):
    reponse = requests.get(f"{API}/datasets/{dataset}/", timeout=30)
    reponse.raise_for_status()
    return reponse.json()["resources"]


def charger(url):
    return pd.read_csv(url, sep=";", dtype={"code_insee": str})


def main():
    for ressource in ressources(DATASET):
        if ressource["format"] != "csv":
            continue
        df = charger(ressource["url"])
        print(ressource["title"], len(df))
        print(df.describe())


if __name__ == "__main__":
    main()
\`\`\`

\`\`\`json
{
  "id": "dvf-agregats-communes",
  "formats": ["csv", "parquet"],
  "archived": false,
  "resources": 4
}
\`\`\``

const tableSample = `| Commune | Code INSEE | Ventes | Prix médian au m² |
| --- | --- | ---: | ---: |
| Bordeaux | \`33063\` | 6 204 | 4 512 € |
| Nantes | \`44109\` | 5 811 | 3 790 € |
| Lille | \`59350\` | 4 977 | 3 655 € |`

const wideTableSample = `| Code INSEE | Commune | Département | Région | Population 2023 | Prix médian au m² | Évolution sur un an |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 33063 | Bordeaux | Gironde | Nouvelle-Aquitaine | 263 118 | 4 512 € | -3,1 % |
| 44109 | Nantes | Loire-Atlantique | Pays de la Loire | 325 070 | 3 790 € | -4,6 % |`

const imageSample = `[![Licence](https://img.shields.io/badge/licence-Etalab%202.0-blue)](https://www.etalab.gouv.fr/licence-ouverte-open-licence/) [![Mise à jour](https://img.shields.io/badge/mise%20%C3%A0%20jour-quotidienne-green)](https://www.data.gouv.fr/) Données mises à jour chaque jour.

![Illustration d’un vélo](/illustrations/_bike.svg "Comptages vélo : un compteur par axe principal")

Le prix médian est calculé sur les ventes de l’année[^1].

[^1]: Source : demandes de valeurs foncières (DVF), hors ventes en l’état futur d’achèvement.`

const codes = {
  sizes: `<!-- Texte principal d’une page -->
<MarkdownViewer :content="dataset.description" size="md" />
<!-- Texte secondaire (par défaut), à côté d’un autre texte qui peut avoir les mêmes titres -->
<MarkdownViewer :content="resource.description" :id-prefix="resource.id" />`,
  text: `<MarkdownViewer :content size="md" />`,
  code: `<MarkdownViewer :content size="md" />`,
  tables: `| Commune | Ventes |
| --- | ---: |
| Bordeaux | 6 204 |`,
  images: `![Texte alternatif](image.png "Légende")

Texte avec une note[^1].

[^1]: Contenu de la note.`,
  generated: `<MarkdownViewer :content="message.text" generated />`,
  dark: `<MarkdownViewer
  class="[--markdown-color:var(--color-white)] [--markdown-muted-color:rgb(255_255_255/0.8)] [--markdown-accent-color:var(--color-white)]"
  :content
  size="md"
/>`,
}

const current = ref('complete')
const currentSize = ref<'md' | 'sm'>('md')

const config = useRuntimeConfig()
const remote = ref<Record<string, string>>({})
const loadError = ref(false)
watch(current, async (key, _, onCleanup) => {
  loadError.value = false
  const sample = samples[key]
  if (!sample || sample.content || Object.hasOwn(remote.value, key)) return
  const url = sample.resourceId
    ? `${config.public.apiBase}/api/1/datasets/${sample.datasetId}/resources/${sample.resourceId}/`
    : sample.datasetId
      ? `${config.public.apiBase}/api/1/datasets/${sample.datasetId}/`
      : `${config.public.apiBase}/api/1/posts/${sample.postSlug}/`
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  try {
    const data = await $fetch<{ description?: string, content?: string }>(url, { signal: controller.signal })
    remote.value[key] = data.description ?? data.content ?? ''
  }
  catch {
    if (!controller.signal.aborted) loadError.value = true
  }
}, { immediate: true })

const content = computed(() => samples[current.value]?.content ?? remote.value[current.value] ?? '')
</script>
