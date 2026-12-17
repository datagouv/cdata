# Écarts et choix du prototype

Branche `prototype/pages` : elle ne couvre que les **pages d’organisation** (P2, P3.1, P5). Les playlists (P1, P4, P6, lien « Présent dans… ») ne sont pas dans cette branche : elles vivent sur `prototype/pages-playlists` (les deux fonctionnalités) et `prototype/playlists` (renommées « collections »).

Points `[À décider]` du cadrage que le prototype a dû trancher. Pour chacun, l’option la plus simple a été retenue ; elle ne vaut pas décision produit.

| Point du cadrage | Choix du prototype |
|---|---|
| P2.3, RG-11, RG-12, RG-17, CL-4 Bloc playlist | Retiré avec les playlists : l’éditeur de pages ne propose que les blocs existants. La page de démonstration de Grand Poitiers garde son bloc texte et montre, à la place de la playlist de l’Intérieur, quatre blocs jeu de données existants (résultats des deux tours et candidatures des municipales 2026, corps électoral de l’Insee). Comme tout bloc jeu de données, ils gardent une copie de l’objet au moment de l’ajout. |
| RG-1 Utilisateurs sans organisation | Non : seules les organisations publient des pages. |
| RG-4, CL-13 Édition simultanée d’un brouillon de version | Non traitée : un seul brouillon de version, le dernier enregistrement l’emporte. |
| RG-6 Historique | Non affiché dans le prototype. |
| RG-10 Description d’une page | Obligatoire pour publier, pas pour enregistrer un brouillon (le titre l’est toujours). |
| RG-11 Blocs exclus | Mêmes exclusions que la présentation d’organisation : pas de sections colorées. |
| RG-13 Forme de l’URL | `/organizations/<organisation>/pages/<titre>-<suffixe>`. L’adresse n’est pas saisie : elle reprend le titre à la création, suivi d’un suffixe aléatoire de 6 caractères qui la rend unique. Elle ne change plus ensuite, même si le titre change. Plus de conflit entre deux pages du même nom (CL-7 sans objet). |
| RG-18 Suppression | Définitive, après confirmation. |
| RG-19 Limites | Aucune. |
| CL-6 Publication sans bloc | Autorisée. |
| CL-7 URL déjà prise dans l’organisation | Sans objet : le suffixe aléatoire de l’adresse évite le conflit (voir RG-13). |
| Question design : onglet | Un onglet « Pages » sur la page d’organisation, à l’adresse `/organizations/<organisation>/pages`, présenté comme les autres onglets : un compteur, puis une carte par page. La carte est le `PostCard` de datagouv-components (famille `ObjectCard`, comme les cartes de jeux de données ou de réutilisations, et celle des articles), avec la couverture de la page (ou l’illustration par défaut), la date de publication et la description. L’onglet n’apparaît que si l’organisation a au moins une page publiée, comme l’onglet « Présentation ». |
| Question design : page publique | Page à part entière, hors de la page d’organisation (ni en-tête ni onglets de l’organisation), en page pleine comme les pages éditoriales (`PostView`) : pas d’en-tête, le fil d’Ariane Accueil › Organisations › organisation › Pages › page posé sur la première section, et le premier bloc titre sert de titre de page (`h1`). Une nouvelle page naît avec une section qui porte ce bloc titre, repris du titre et de la description saisis. Comme pour les pages éditoriales, le titre des paramètres (carte, onglet du navigateur, moteurs de recherche) et celui du bloc titre ne sont plus liés ensuite. Sous le fil d’Ariane, juste au-dessus du titre, un espace de métadonnées repris de l’en-tête des thématiques (`pages/topics/[id].vue`) : logo et nom certifié de l’organisation (lien vers sa page), puis « Mise à jour le <date> », date de la dernière publication de la version en ligne (« Pas encore publiée » pour un brouillon). L’adresse reste rattachée à l’organisation (RG-13). |
| Question design : couverture | Même champ que la couverture d’un article, dans les paramètres de la page ; facultative. Affichée dans la carte de l’onglet « Pages », pas sur la page (page pleine). La page de démonstration utilise l’illustration `_elected.svg` du site. |
| Question design : administration | Le vrai menu d’administration de l’organisation (`AdminSidebarMenu`), avec une entrée « Pages » ; les autres entrées mènent à la vraie administration, qui demande une connexion. |
| Question design : modification d’une page | Comme la présentation d’organisation : sur la page elle-même, les membres ont la bascule « Modifier / Prévisualiser » (`?edit=true`), l’éditeur de blocs et sa barre de sauvegarde, avec l’interrupteur de publication. Passer à l’aperçu abandonne les changements non sauvegardés. En aperçu, les membres voient la dernière version enregistrée (le brouillon de version s’il existe) ; les visiteurs, la version en ligne. |
| Question design : titre, adresse et description | Comme pour un article (l’adresse se lit sans se modifier) : dans les paramètres de la page (bouton « Paramètres » sur la page, administration simulée), avec dépublier et supprimer. Si la publication est refusée faute de description (RG-10), un message sur la page renvoie aux paramètres et les blocs restent en cours de modification. |
| Question design : création d’une page | La page naît en brouillon avec son titre, son adresse générée et sa description, puis on arrive directement sur la page en modification, comme une présentation pas encore configurée. Entrée « Pages » du menu d’administration avec l’icône des articles (`RiArticleLine`) ; la liste mène à la page, à sa modification et à ses paramètres. |
| P5.3 Dépublier une page avec un brouillon de version | Le brouillon de version devient le contenu du brouillon : rien n’est perdu. |

Non tranchés, sans effet sur le prototype : indicateurs, CL-11.

## Écarts techniques

- Données réelles lues sur www.data.gouv.fr (proxy local `/__prod`), car les objets du scénario n’existent pas sur demo.
- Correction d’un défaut existant de cdata, en développement seulement : dans une section vide, le commentaire placé dans le slot d’`AddBlocDropdown` (`components/Pages/BlocsList.vue`) faisait échouer le `MenuButton` (`as="template"`), et l’on ne pouvait pas ajouter de bloc dans une nouvelle section. Le commentaire est sorti du slot. La présentation d’organisation avait le même défaut en développement ; à proposer à cdata.
- Pages et brouillons simulés dans le navigateur (`prototype/store.ts`, fixture `prototype/fixtures/pages.json`, clé `proto-pages-v1` du localStorage), aucune écriture sur l’API.
- Hors prototype : mise en avant dans la présentation d’organisation (P3.2, elle écrit sur l’API réelle), historique (RG-6), sitemap et API publique (RG-15).
- Correction d’un défaut de `components/Pages/TitleBloc.vue` : le `mb-0` du titre annulait l’espacement `space-y-2.5`, si bien que le sous-titre touchait le titre ; l’écart passe par `flex flex-col gap-2.5`. Le titre de page (`text-4.5xl`) n’avait pas d’interlignage propre : en modification, un titre sur deux lignes se chevauchait. Ajout de `leading-12`. À proposer à cdata.
- Captures pour l’issue : `prototype/issue.spec.ts` les écrit dans `docs/prototype/issue/`, sans le badge des outils de Nuxt et coupées avant le pied de page.
