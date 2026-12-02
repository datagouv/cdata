# Écarts et choix du prototype

Branche `prototype/pages` : elle ne couvre que les **pages d’organisation** (P2, P3.1, P5). Les playlists (P1, P4, P6, lien « Présent dans… ») ne sont pas dans cette branche : elles vivent sur `prototype/pages-playlists` (les deux fonctionnalités) et `prototype/playlists` (renommées « collections »).

Points `[À décider]` du cadrage que le prototype a dû trancher. Pour chacun, l’option la plus simple a été retenue ; elle ne vaut pas décision produit.

| Point du cadrage | Choix du prototype |
|---|---|
| P2.3, RG-11, RG-12, RG-17, CL-4 Bloc playlist | Retiré avec les playlists : l’éditeur de pages ne propose que les blocs existants. La page de démonstration de Grand Poitiers garde son bloc texte et montre, à la place de la playlist de l’Intérieur, quatre blocs jeu de données existants (résultats des deux tours et candidatures des municipales 2026, corps électoral de l’Insee). Comme tout bloc jeu de données, ils gardent une copie de l’objet au moment de l’ajout. |
| RG-1 Utilisateurs sans organisation | Non : seules les organisations publient des pages. |
| RG-4, CL-13 Édition simultanée d’un brouillon de version | Non traitée : un seul brouillon de version, le dernier enregistrement l’emporte. |
| RG-6 Historique | Non affiché dans le prototype. |
| RG-10 Description d’une page | Obligatoire pour publier, pas pour enregistrer un brouillon (le titre et l’URL le sont toujours). |
| RG-11 Blocs exclus | Mêmes exclusions que la présentation d’organisation : pas de sections colorées. |
| RG-13 Forme de l’URL | `/organizations/<organisation>/pages/<slug>`. Un changement d’URL casse l’ancienne, sans redirection. |
| RG-13 Saisie de l’URL d’une page | Proposée d’après le titre tant que l’organisation ne la modifie pas ; ne suit plus le titre une fois la page publiée. Unique parmi les pages de l’organisation. |
| RG-18 Suppression | Définitive, après confirmation. |
| RG-19 Limites | Aucune. |
| CL-6 Publication sans bloc | Autorisée. |
| CL-7 URL déjà prise dans l’organisation | Refus avec un message explicite. |
| Question design : onglet | Un onglet « Pages » sur la page d’organisation, à l’adresse `/organizations/<organisation>/pages`, avec les pages en cartes d’articles (`PostCard`). Il n’apparaît que si l’organisation a au moins une page publiée, comme l’onglet « Présentation ». |
| Question design : page publique | Sous l’en-tête et les onglets de l’organisation, sur toute la largeur comme la présentation : titre, organisation, date et description, puis les blocs en lecture. L’onglet n’est pas mis en évidence sur une page (il ne l’est que sur sa propre adresse, comme pour les autres onglets). |
| Question design : administration | Le vrai menu d’administration de l’organisation (`AdminSidebarMenu`), avec une entrée « Pages » ; les autres entrées mènent à la vraie administration, qui demande une connexion. |
| Question design : création et publication d’une page | La page naît en brouillon avec son titre, son URL et sa description, puis ses blocs se composent dans l’éditeur. La publication passe par l’interrupteur de la barre de sauvegarde, comme la présentation d’organisation. Entrée « Pages » du menu d’administration avec l’icône des articles (`RiArticleLine`), dont les pages reprennent la forme. |
| Question design : aperçu d’une page | Bascule « Modifier / Prévisualiser » comme la présentation d’organisation. L’aperçu montre la dernière version enregistrée (le brouillon de version s’il existe), dans l’affichage public ; passer à l’aperçu abandonne les changements non sauvegardés, comme pour la présentation. |
| P5.3 Dépublier une page avec un brouillon de version | Le brouillon de version devient le contenu du brouillon : rien n’est perdu. |

Non tranchés, sans effet sur le prototype : indicateurs, CL-11.

## Écarts techniques

- Données réelles lues sur www.data.gouv.fr (proxy local `/__prod`), car les objets du scénario n’existent pas sur demo.
- Pages et brouillons simulés dans le navigateur (`prototype/store.ts`, fixture `prototype/fixtures/pages.json`, clé `proto-pages-v1` du localStorage), aucune écriture sur l’API.
- Hors prototype : mise en avant dans la présentation d’organisation (P3.2, elle écrit sur l’API réelle), historique (RG-6), sitemap et API publique (RG-15).
