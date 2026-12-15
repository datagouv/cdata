// Contents shown on /design/markdown. The `real…` entries are loaded from the API.
export type MarkdownSample = { label: string, content?: string, datasetId?: string, resourceId?: string, postSlug?: string }

export const markdownSamples: Record<string, MarkdownSample> = {
  complete: { label: 'Référence complète', content: `# Titre de niveau 1

Ce document rassemble les syntaxes prises en charge par l’interpréteur Markdown de data.gouv.fr.

## Titre de niveau 2

### Titre de niveau 3

#### Titre de niveau 4

##### Titre de niveau 5

###### Titre de niveau 6

---

## Texte et emphases

Un paragraphe simple avec du **texte en gras**, du *texte en italique*, du ***gras italique*** et du ~~texte barré~~.

Voici du \`code en ligne\`, un caractère Markdown échappé : \\*astérisque\\*, et une ligne qui se termine par deux espaces
pour produire un retour à la ligne explicite.

Les liens peuvent être [intégrés au texte](https://www.data.gouv.fr/), écrits sous forme d’URL automatique comme https://www.data.gouv.fr ou utiliser une [référence][documentation].

[documentation]: https://guides.data.gouv.fr/ "Guides data.gouv.fr"

Une image doit comporter un texte alternatif qui décrit son contenu pour les personnes qui ne peuvent pas la voir.

![Illustration d’un vélo](/illustrations/_bike.svg "Légende tirée du titre de l’image")

## Citations

> Une citation simple peut contenir du **gras** et un [lien](https://www.data.gouv.fr/).
>
> Elle peut s’étendre sur plusieurs paragraphes.
>
> > Une citation peut également être imbriquée.

## Listes

- Élément de liste non ordonnée
- Élément avec sous-liste
  - Sous-élément A
  - Sous-élément B
    1. Niveau ordonné imbriqué
    2. Deuxième niveau ordonné
- Dernier élément

1. Première étape
2. Deuxième étape
3. Troisième étape
   1. Sous-étape
   2. Autre sous-étape

## Liste de tâches

- [x] Élément terminé
- [ ] Élément à faire
- [ ] Élément avec du **texte important**

## Tableau

| Aligné à gauche | Centré | Aligné à droite | Texte long |
| :--- | :---: | ---: | --- |
| Valeur A | 12 | 1 250 € | Une cellule contenant une description plus longue |
| Valeur B | **24** | 980 € | Une cellule avec du *texte mis en valeur* |
| Valeur C | \`CSV\` | 42 € | [Consulter](https://www.data.gouv.fr/) |

## Blocs de code

Bloc avec langage déclaré et coloration syntaxique :

\`\`\`json
{
  "title": "Jeu de données de démonstration",
  "formats": ["CSV", "JSON"],
  "published": true
}
\`\`\`

Bloc sans langage déclaré :

\`\`\`
GET /api/1/datasets/?page_size=20
Accept: application/json
\`\`\`

## HTML nettoyé

Le moteur accepte certains éléments HTML sûrs, par exemple <strong>un texte fort</strong>, <em>une emphase</em> ou un indice H<sub>2</sub>O. Les éléments et attributs dangereux sont supprimés avant affichage.

## Autres caractères

Les entités HTML sont interprétées : &copy; &amp; &rarr;. Les emojis restent du texte : 🇫🇷 📊 ✅.

---

Fin de la référence.` },
  dataset: { label: 'Présentation de données', content: `# Observatoire des mobilités actives

Ce jeu de données rassemble les **comptages vélo** réalisés dans 12 métropoles françaises entre 2019 et 2024.

## À retenir

- plus de **45 millions** de passages observés ;
- des données mises à jour chaque mois ;
- un historique harmonisé et documenté.

> Les valeurs sont consolidées le 5 de chaque mois. Les données les plus récentes peuvent encore évoluer.

| Territoire | Compteurs | Dernière mise à jour |
| --- | ---: | --- |
| Bordeaux Métropole | 18 | 05/11/2026 |
| Métropole de Lyon | 24 | 04/11/2026 |
| Nantes Métropole | 15 | 05/11/2026 |

Consultez la [documentation complète](https://www.data.gouv.fr/) avant toute réutilisation.

\`\`\`json
{
  "frequence": "mensuelle",
  "format": "CSV",
  "licence": "Licence Ouverte 2.0"
}
\`\`\`` },
  assistant: { label: 'Réponse de l’assistant', content: `Voici les **3 communes** où le prix médian a le plus baissé sur un an, d'après la ressource *Prix au m² par commune* :

| Commune | Prix médian au m² | Évolution |
| --- | ---: | ---: |
| Nantes | 3 790 € | -4,6 % |
| Bordeaux | 4 512 € | -3,1 % |
| Clermont-Ferrand | 2 205 € | -2,4 % |

### Méthode

1. Filtre sur les communes avec au moins 100 ventes.
2. Tri par évolution croissante.

La requête utilisée :

\`\`\`sql
SELECT commune, prix_m2_median, evolution_1an
FROM prix_communes
WHERE nb_ventes >= 100
ORDER BY evolution_1an ASC
LIMIT 3;
\`\`\`

> Les ventes des trois derniers mois ne sont pas encore toutes enregistrées.

Source : [Prix de l'immobilier par commune](https://www.data.gouv.fr/datasets/prix-de-limmobilier-par-commune-agregats-dvf).` },
  stress: { label: 'Cas limites', content: `## Longue URL

Source : https://www.data.gouv.fr/api/1/datasets/r/0a1b2c3d-4e5f-6a7b-8c9d-0e1f2a3b4c5d?format=csv&delimiter=%3B&encoding=utf-8&page_size=100000

Identifiant : \`fr-200046977-observatoire-des-mobilites-actives-comptages-velo-2019-2024\`

## Tableau large

| Code INSEE | Commune | Département | Région | Population 2021 | Population 2022 | Population 2023 | Surface (km²) | Densité | Prix médian au m² | Nombre de ventes | Évolution sur un an |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 33063 | Bordeaux | Gironde | Nouvelle-Aquitaine | 260 958 | 261 804 | 263 118 | 49,36 | 5 331 | 4 512 € | 6 204 | -3,1 % |
| 44109 | Nantes | Loire-Atlantique | Pays de la Loire | 320 732 | 323 204 | 325 070 | 65,19 | 4 987 | 3 790 € | 5 811 | -4,6 % |

## Longue ligne de code

\`\`\`bash
curl -s "https://www.data.gouv.fr/api/1/datasets/?q=mobilites%20actives&organization=534fff75a3a7292c64a77de4&page_size=100&sort=-last_update" | jq '.data[] | {id, title, last_update}'
\`\`\`

## Image sans texte alternatif

![](/illustrations/_bus.svg)

## Badges dans une ligne

[![Licence](https://img.shields.io/badge/licence-Etalab%202.0-blue)](https://www.etalab.gouv.fr/licence-ouverte-open-licence/) [![Mise à jour](https://img.shields.io/badge/mise%20%C3%A0%20jour-quotidienne-green)](https://www.data.gouv.fr/) Données mises à jour chaque jour.

## Note de bas de page

Le prix médian est calculé sur les ventes de l’année[^1].

[^1]: Source : demandes de valeurs foncières (DVF), hors ventes en l’état futur d’achèvement.

## Tableau avec une URL en texte

| Fichier | Adresse |
| --- | --- |
| Export | https://static.data.gouv.fr/resources/prix-immobilier/20261204-120000/export-communes-2026-12-04-version-definitive.csv |

## Titres de niveaux 4 à 6

#### Titre de niveau 4

Texte sous un titre de niveau 4.

##### Titre de niveau 5

Texte sous un titre de niveau 5.

###### Titre de niveau 6

Texte sous un titre de niveau 6.
` },
  codeBlocks: { label: 'Blocs de code réels', content: `Extraits de descriptions publiées sur data.gouv.fr (audit de décembre 2026). Les deux premiers sont du texte balisé comme du code par accident.

Liste entourée de trois accents graves (fiche d’API) :

\`\`\`
- Services de l’État,
- Établissements publics de l’État,
- Collectivités territoriales,
- Agences d’urbanisme
\`\`\`

Lignes indentées de quatre espaces, conservées comme du texte ordinaire pour éviter les blocs de code involontaires.

    Etape 1 (20 Mai 2026) : Lagny-le-Sec - Laon - Vainqueur : nom du coureur (pays, équipe)

Vrai code sans langage déclaré, une seule ligne très longue :

\`\`\`
dtype = {'code_insee': str, 'nom_standard': str, 'nom_sans_pronom': str, 'nom_a': str, 'nom_de': str, 'nom_sans_accent': str, 'nom_standard_majuscule': str, 'typecom': str}
\`\`\`

Vrai code sans langage déclaré, sur plusieurs lignes :

\`\`\`
{
  "insee": "95628",
  "success": true,
  "document": { "typeref": "02" }
}
\`\`\`

Vrai code avec langage :

\`\`\`sh
curl -X GET "https://natinfo.app/api/natinfo/search/?q=ligne%20continue" -H "Accept: application/json"
\`\`\`
` },
  realDpe: { label: 'Réel : DPE (ADEME)', datasetId: '67f7e557cb268460ce66c8d4' },
  realDvf: { label: 'Réel : description en bloc de code', datasetId: '6a996a3bf27efe1edd831a07' },
  realResource: { label: 'Réel : description de ressource', datasetId: '6a996a3bf27efe1edd831a07', resourceId: 'aa6fd0f9-ce8f-4454-807f-2ba141191585' },
  realPost: { label: 'Réel : article', postSlug: 'une-nouvelle-navigation-pour-explorer-les-ressources' },
}
