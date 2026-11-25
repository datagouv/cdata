# Écarts et choix du prototype

Points `[À décider]` du cadrage que le prototype a dû trancher. Pour chacun, l’option la plus simple a été retenue ; elle ne vaut pas décision produit.

| Point du cadrage | Choix du prototype |
|---|---|
| P1.4 Note par élément | Pas de note. Les champs `title` et `description` de l’élément (forme `TopicElement`) restent disponibles. |
| RG-1 Utilisateurs sans organisation | Non : seules les organisations publient pages et playlists. |
| RG-4, CL-13 Édition simultanée d’un brouillon de version | Non traitée : un seul brouillon de version, le dernier enregistrement l’emporte. |
| RG-6 Historique | Non affiché dans le prototype. |
| RG-7 Description d’une playlist | Facultative. |
| RG-9 Ordre des éléments | Choisi par l’organisation (glisser-déposer), ordre d’ajout par défaut. |
| RG-11 Blocs exclus | Mêmes exclusions que la présentation d’organisation : pas de sections colorées. |
| RG-13 Forme de l’URL | `/organizations/<organisation>/playlists/<slug>` et `/organizations/<organisation>/pages/<slug>`. Un changement d’URL casse l’ancienne, sans redirection. |
| RG-14 Ordre et nombre dans « Présent dans… » | Toutes les playlists publiées, de la plus récente à la plus ancienne ; « Voir plus » au-delà de 3. |
| RG-18 Suppression | Définitive, après confirmation. |
| RG-19 Limites | Aucune. |
| CL-5 Tous les éléments indisponibles | Playlist affichée avec le message « Aucun élément disponible ». |
| P6.3 Signalement aux membres | Dans l’éditeur de la playlist : un bandeau avec le nombre d’éléments indisponibles et ce que voient les visiteurs, et chaque élément marqué « Indisponible » à sa place, avec son bouton « Retirer ». Rien dans la liste des playlists. |
| RG-17, CL-4 Playlist dépubliée intégrée dans une page | Bloc masqué aux visiteurs, sans trace ; le reste de la page est inchangé. Signalé aux membres de la page par un bandeau en haut de l’éditeur et dans le bloc lui-même. Le bloc garde sa référence : il réapparaît si la playlist est republiée. |
| RG-16 Ce que voit le visiteur | Rien : ni mention, ni emplacement vide. Le nombre d’éléments affiché ne compte que les éléments visibles, sur la playlist, dans le bloc d’une page et sur la carte de l’onglet. |
| CL-6 Publication sans bloc ou sans élément | Autorisée. |
| CL-7 URL déjà prise dans l’organisation | Refus avec un message explicite. |
| CL-8 Objet ajouté deux fois | Refusé : le sélecteur ne propose pas un objet déjà présent. |
| Question design : affichage du bloc playlist | Tous les éléments disponibles, par section, puis un lien « Voir la playlist ». Le bloc prend toute la largeur d’une section (pas dans une colonne ni un accordéon). |
| Question design : onglets | Un onglet « Playlists » à l’étape 1, renommé « Pages et playlists » à l’étape 2 : les pages d’abord (cartes d’articles `PostCard`), puis les playlists (`TopicCard`). L’onglet n’apparaît que si l’organisation a au moins une page ou une playlist publiée, comme l’onglet « Présentation ». Son adresse reste `/organizations/<organisation>/playlists`. |
| Question design : page publique | Sous l’en-tête et les onglets de l’organisation, sur toute la largeur comme la présentation : titre, organisation, date et description, puis les blocs en lecture. L’onglet n’est pas mis en évidence sur une page ou une playlist (il ne l’est que sur sa propre adresse, comme pour les autres onglets). |
| Question design : carte de playlist | Carte `TopicCard` existante, avec les compteurs de la vue visiteur (sans les éléments indisponibles). |
| Question design : icône | `RiBookShelfLine`, celle des thématiques (`TopicCard`, menu d’administration du site), partout : menu, lien inverse, cartes. |
| Question design : lien « Présent dans… » | Dans le panneau « Informations » de la fiche, à côté du DOI, et non dans les métadonnées latérales. |
| Question design : administration | Le vrai menu d’administration de l’organisation (`AdminSidebarMenu`), avec une entrée « Playlists » ; les autres entrées mènent à la vraie administration, qui demande une connexion. |
| Hors cadrage : sections d’une playlist | Ajoutées à la demande d’Antonin : sections facultatives avec titre (obligatoire) et description, dans l’ordre choisi ; éléments sans section affichés en premier. Rangées dans `extras.sections` de la playlist, chaque élément pointant vers la sienne par `extras.section` (même principe que `extras.ecospheres.group` sur ecologie.data.gouv.fr, qui ne porte qu’un libellé). Une section dont tous les éléments sont indisponibles est masquée aux visiteurs. |
| RG-10 Description d’une page | Obligatoire pour publier, pas pour enregistrer un brouillon (le titre et l’URL le sont toujours). |
| RG-13 Saisie de l’URL d’une page | Proposée d’après le titre tant que l’organisation ne la modifie pas ; ne suit plus le titre une fois la page publiée. Unique parmi les pages de l’organisation (les playlists ont leur propre chemin). |
| Question design : création et publication d’une page | La page naît en brouillon avec son titre, son URL et sa description, puis ses blocs se composent dans l’éditeur. La publication passe par l’interrupteur de la barre de sauvegarde, comme la présentation d’organisation. Entrée « Pages » du menu d’administration avec l’icône des articles (`RiArticleLine`), dont les pages reprennent la forme. |
| Question design : aperçu d’une page | Bascule « Modifier / Prévisualiser » comme la présentation d’organisation. L’aperçu montre la dernière version enregistrée (le brouillon de version s’il existe), dans l’affichage public ; passer à l’aperçu abandonne les changements non sauvegardés, comme pour la présentation. |
| P5.3 Dépublier un contenu avec un brouillon de version | Le brouillon de version devient le contenu du brouillon : rien n’est perdu. Même règle pour les pages et les playlists. |
| Question ouverte : brouillon et `Topic.private` | État porté par un champ `published` (date ou `null`), comme `Post` ; `private` n’est pas utilisé. |

Non tranchés, sans effet sur le prototype : indicateurs, CL-11, CL-12.

## Écarts techniques

- Données réelles lues sur www.data.gouv.fr (proxy local `/__prod`), car les objets du scénario n’existent pas sur demo.
- États « supprimé », « privé » et « archivé » du scénario P6 forcés sur des objets réels par `prototype/fixtures/availability.json`.
- Vu de l’API publique, un objet supprimé et un objet privé répondent tous deux 404 : l’édition affiche « Indisponible (supprimé ou privé) » sans les distinguer.
- Pour la même raison, un objet réellement supprimé n’a plus de titre lisible : l’édition n’afficherait que son type et son identifiant. Dans le prototype, les objets « supprimés » existent encore et gardent leur titre. Piste : garder le titre de l’objet dans l’élément de playlist au moment de l’ajout (champ `title` de `TopicElement`).
- Le bloc playlist est déclaré dans le registre commun des blocs : il apparaît aussi dans l’éditeur de la présentation d’organisation et des articles. Il pourrait servir à la mise en avant (P3.2), non testée car la présentation s’enregistre sur l’API réelle.
- Hors prototype : mise en avant dans la présentation d’organisation (P3.2, elle écrit sur l’API réelle), historique (RG-6), lien inverse sur les fiches d’API et de réutilisations.
