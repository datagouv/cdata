# Prototype : pages et playlists des organisations

Ce fichier cadre un **prototype** construit sur une branche de cdata. Ce n’est pas une fonctionnalité destinée à être fusionnée telle quelle.

## Objectif

Rendre testables, auprès de l’équipe et des organisations pilotes, les parcours du cadrage `docs/prototype/cadrage.md` (P1 à P6), avec un scénario réaliste.

Questions auxquelles le prototype doit permettre de répondre :
- [À compléter par Antonin : 2 ou 3 questions, par exemple la différence entre playlist et page est-elle comprise ? le lien « Présent dans… » est-il remarqué ? le brouillon de version est-il compris ?]

## Règles

- **Le cadrage fait foi.** Citer les parcours et règles (P1, RG-12, CL-4…) dans les plans et les messages de commit. Un point marqué `[À décider]` ne se tranche pas en silence : choisir l’option la plus simple, la noter dans `docs/prototype/ecarts.md` et le signaler.
- **Aucun changement d’API ni de backend.** Ne pas modifier udata, ne rien écrire sur l’API réelle.
- **Données réelles en lecture** : jeux de données, API, réutilisations et organisations sont lus depuis l’API publique (`NUXT_PUBLIC_API_BASE`, par exemple `https://www.data.gouv.fr` ou `https://demo.data.gouv.fr`).
- **Nouveaux objets simulés** : playlists, pages d’organisation et brouillons de version vivent dans une couche simulée isolée (`prototype/`, fixtures JSON et un store), dont la forme imite `Topic` / `TopicElement` (playlists) et `Post` avec blocs (pages), pour pouvoir brancher l’API plus tard.
- **Pas d’authentification nécessaire** : les écrans d’administration du prototype sont accessibles sans connexion, sous des routes dédiées, avec un sélecteur « Je suis membre de… » simulé.
- **Réutiliser l’existant** : composants de `datagouv-components`, DSFR, éditeur de blocs des pages éditoriales (`components/Pages/`), cartes jeux de données, API et réutilisations, page d’organisation (`pages/organizations/[oid]/`). Ne pas créer de composant visuel quand un composant existant fait l’affaire.
- **Isoler le code du prototype** pour pouvoir le retirer facilement : nouvelles routes et composants préfixés ou rangés sous `prototype/`, modifications minimales et commentées des fichiers existants (fiche jeu de données pour le lien inverse, page d’organisation pour l’onglet).
- **Petits pas** : un écran par étape, une capture Playwright par écran (`docs/prototype/captures/`), un commit par écran.
- Textes de l’interface en français, typographie française (’, « », espace avant : ; ! ?).

## Scénario de démonstration

- Le ministère de l’Intérieur publie une playlist « Élections » : ses propres jeux de données électoraux, plus des jeux de données de l’INSEE (objets d’un autre producteur).
- Une collectivité publie une page « Les élections municipales sur notre territoire » qui intègre la playlist de l’Intérieur et un bloc texte.
- La fiche d’un jeu de données de l’INSEE affiche « Présent dans : Élections (ministère de l’Intérieur) ».
- Cas forcés pour P6 : un élément supprimé, un élément privé, un élément archivé.

Les identifiants réels sont à chercher via l’API, pas à inventer.
