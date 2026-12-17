# Pages et playlists des organisations : cadrage

Statut : brouillon pour discussion d’équipe · 25 novembre 2026

## Contexte et problème

Les organisations veulent mettre leurs données en récit sur data.gouv.fr, au-delà de leur page de présentation : regrouper des données sur un sujet (par exemple « élections »), expliquer leur démarche (par exemple la démarche open data d’une collectivité), et à terme suivre des indicateurs dans un tableau de bord.

Aujourd’hui :

- les pages éditoriales de data.gouv.fr (`Post` de type `page`, composées de blocs) ne peuvent appartenir qu’à un utilisateur, pas à une organisation ;
- les topics (`Topic`) peuvent appartenir à une organisation, contiennent des jeux de données, API et réutilisations, avec une note possible par élément, et savent retrouver les topics qui contiennent un objet donné ;
- la page d’organisation dispose de blocs de présentation (bêta, pilotes Culture, Intérieur, Antibes) ;
- les visualisations (`Chart`) existent comme objet, mais il n’existe pas encore de bloc pour les intégrer dans une page.

## Objectifs et indicateurs de succès

Objectifs :

- permettre à une organisation de publier des playlists et des pages rattachées à sa page d’organisation ;
- rendre ces contenus découvrables depuis les objets qu’ils mettent en avant et depuis les moteurs de recherche ;
- préparer les tableaux de bord, qui seront des pages contenant des visualisations.

Indicateurs : [À décider : indicateurs et cibles. Pistes : nombre d’organisations ayant publié au moins une playlist ou une page, visites de ces contenus, clics depuis le lien « Présent dans… »]

## Publics concernés

- Membres d’une organisation : créent, éditent et publient.
- Visiteurs, connectés ou non : consultent les pages et playlists publiées, les découvrent depuis les fiches d’objets ou un moteur de recherche.
- Producteurs dont les objets figurent dans la playlist d’une autre organisation : voient le lien inverse sur leurs fiches.
- Réutilisateurs et agents IA : accèdent aux contenus publiés via l’API.

## Périmètre

- MVP, livré en deux étapes :
  - étape 1, playlists : création, brouillon et publication, historique, onglet et mise en avant sur la page d’organisation, lien « Présent dans… » sur les fiches d’objets, sitemap et API ;
  - étape 2, pages : éditeur à blocs existant et bloc playlist, brouillon et publication, historique, onglet et mise en avant sur la page d’organisation, sitemap et API.
- Ensuite : bloc visualisation, dès que le Data Studio permet la publication publique (couvre les tableaux de bord) ; recherche interne des pages et playlists si le volume le justifie ; modèles de page si des usages récurrents apparaissent ; exposition aux agents IA (serveur MCP).
- Hors périmètre : éditeur HTML/CSS libre ; objet tableau de bord distinct (grille, filtres globaux) ; envoi programmé ; mode présentation.

## Décisions

1. La playlist est un objet autonome (titre, description, liste d’objets), qu’une page peut intégrer.
2. Un seul objet page, sans modèle. Un tableau de bord est une page contenant des visualisations.
3. Pages et playlists vivent sous l’organisation, avec une URL rattachée à celle-ci.
4. Découvrabilité par le lien inverse, le sitemap et l’API ; pas de recherche interne au départ.
5. Tout objet public peut être ajouté, quel que soit son producteur ; le lien inverse s’affiche aussi chez les autres producteurs.
6. Les pages sortent avant les visualisations ; le bloc visualisation arrive ensuite.
7. Droits alignés sur les jeux de données ; deux états, brouillon et publié ; historique des modifications.
8. Le lien « Présent dans… » ne remonte que les playlists, pas les pages.
9. Un objet supprimé ou passé en privé est masqué aux visiteurs et signalé à l’organisation ; un objet archivé reste affiché avec son badge.
10. La modification d’un contenu publié passe par un brouillon de version : la version en ligne reste visible jusqu’à la publication de la nouvelle.
11. Un producteur qui ne souhaite pas figurer dans la playlist d’une autre organisation passe par le signalement existant ; pas de droit de retrait.
12. Le bloc playlist peut intégrer toute playlist publiée, de n’importe quelle organisation.
13. Livraison en deux étapes : playlists d’abord, pages ensuite.

## Parcours

### P1. Créer et publier une playlist

1. Un membre de l’organisation ouvre l’espace d’administration de l’organisation et choisit de créer une playlist.
2. Il saisit un titre et une description.
3. Il recherche et ajoute des objets publics : jeux de données, API, réutilisations, de n’importe quel producteur.
4. Il peut ajouter une note à chaque élément [À décider : note par élément au MVP].
5. Il enregistre : la playlist est en brouillon, visible des seuls membres.
6. Il publie : la playlist devient visible de tous, apparaît sur la page de l’organisation et sur les fiches des objets qu’elle contient.

### P2. Créer et publier une page

1. Un membre de l’organisation crée une page.
2. Il saisit un titre, une URL et une description.
3. Il compose la page avec les blocs disponibles, dont le bloc playlist.
4. Il enregistre en brouillon, puis publie.
5. La page publiée est accessible par son URL, listée sur la page de l’organisation, présente dans le sitemap et l’API.

### P3. Mettre en avant sur la page d’organisation

1. Les pages et playlists publiées apparaissent automatiquement dans un onglet de la page d’organisation.
2. Un membre peut en mettre en avant dans les sections de présentation de la page d’organisation.

### P4. Découvrir une playlist depuis une fiche

1. Un visiteur consulte la fiche d’un jeu de données, d’une API ou d’une réutilisation.
2. Il voit la liste des playlists publiées qui contiennent cet objet, avec l’organisation qui les publie.
3. Il ouvre une playlist et découvre les autres objets.

### P5. Modifier, dépublier, supprimer

1. Un membre modifie une page ou une playlist publiée : ses changements sont enregistrés dans un brouillon de version, la version en ligne reste inchangée.
2. Il publie le brouillon de version : il remplace la version en ligne. Il peut aussi l’abandonner.
3. Il peut dépublier un contenu : il disparaît pour les visiteurs.
4. Il peut supprimer un contenu.

### P6. Gérer les éléments indisponibles

1. Un objet d’une playlist ou d’une page est supprimé ou passe en privé.
2. Les visiteurs ne le voient plus.
3. Les membres de l’organisation le voient signalé comme indisponible dans l’édition et peuvent le retirer.
4. S’il redevient public, il réapparaît sans action.

## Règles métier

- RG-1 : Une page ou une playlist appartient à une organisation. [À décider : les utilisateurs sans organisation peuvent-ils en créer ?]
- RG-2 : Tout membre de l’organisation peut créer, modifier, publier, dépublier et supprimer, avec les mêmes droits que pour les jeux de données.
- RG-3 : Deux états : brouillon (visible des seuls membres) et publié (visible de tous).
- RG-4 : Un contenu publié modifié a au plus un brouillon de version, visible des seuls membres ; sa publication remplace la version en ligne. [À décider : plusieurs membres peuvent-ils éditer le même brouillon de version en même temps]
- RG-5 : Un contenu en brouillon n’apparaît ni sur la page d’organisation, ni dans le lien inverse, ni dans le sitemap, ni dans l’API publique.
- RG-6 : Chaque modification est conservée dans un historique. [À décider : qui peut le consulter]
- RG-7 : Une playlist a un titre obligatoire et une description [À décider : obligatoire ou facultative].
- RG-8 : Une playlist contient des jeux de données, API et réutilisations publics, de tout producteur. Les visualisations viendront avec le bloc visualisation.
- RG-9 : [À décider : ordre des éléments d’une playlist, choisi par l’organisation ou automatique]
- RG-10 : Une page publiée a obligatoirement un titre, une URL et une description.
- RG-11 : Une page utilise les blocs de l’éditeur éditorial existant, plus un bloc playlist. [À décider : blocs exclus, par exemple les sections colorées déjà interdites dans la présentation d’organisation]
- RG-12 : Le bloc playlist peut intégrer toute playlist publiée, de n’importe quelle organisation, et affiche sa version publiée en cours.
- RG-13 : L’URL d’une page ou d’une playlist est rattachée à l’organisation et unique au sein de celle-ci. [À décider : forme exacte, comportement en cas de changement d’URL]
- RG-14 : La fiche d’un objet public liste les playlists publiées qui le contiennent, toutes organisations confondues, avec le nom de l’organisation. [À décider : ordre et nombre affichés]
- RG-15 : Pages et playlists publiées figurent dans le sitemap et l’API publique, et portent les métadonnées de partage (titre, description). Elles n’apparaissent pas dans la recherche interne.
- RG-16 : Un élément supprimé ou passé en privé est masqué aux visiteurs, signalé aux membres dans l’édition, et réapparaît s’il redevient public. Un élément archivé reste affiché avec son badge.
- RG-17 : Une playlist dépubliée ou supprimée disparaît du lien inverse et est masquée aux visiteurs dans les pages qui l’intègrent, avec un signalement aux membres de ces pages (RG-16).
- RG-18 : [À décider : suppression définitive ou récupérable]
- RG-19 : [À décider : nombre maximal de pages, de playlists par organisation, d’éléments par playlist]

## Cas limites et erreurs

- CL-1 : Un objet d’une playlist est supprimé : masqué aux visiteurs, signalé aux membres (RG-16).
- CL-2 : Un objet passe en privé puis redevient public : masqué puis réaffiché sans action (RG-16).
- CL-3 : Un objet est archivé : reste affiché avec son badge (RG-16).
- CL-4 : Une playlist intégrée dans la page d’une autre organisation est dépubliée : le bloc est masqué aux visiteurs de cette page, signalé à ses membres (RG-17).
- CL-5 : Tous les éléments d’une playlist publiée deviennent indisponibles : [À décider : playlist affichée vide, ou masquée]
- CL-6 : Publication d’une page sans bloc ou d’une playlist sans élément : [À décider : autorisée ou refusée]
- CL-7 : Deux contenus de la même organisation demandent la même URL : [À décider : refus avec message explicite, ou suffixe automatique] (RG-13)
- CL-8 : Un objet est ajouté deux fois à la même playlist : [À décider : refus ou doublon autorisé]
- CL-9 : Le membre qui a créé un contenu quitte l’organisation : le contenu reste à l’organisation (RG-1).
- CL-10 : Un producteur ne souhaite pas que ses objets figurent dans la playlist d’une autre organisation : il utilise le signalement existant, traité par l’équipe ; il ne peut pas retirer l’objet lui-même.
- CL-11 : L’organisation propriétaire est supprimée : [À décider : sort de ses pages et playlists]
- CL-12 : Un jeu de données moissonné est supprimé puis recréé sous un nouvel identifiant : l’ancien élément devient indisponible (RG-16), le nouveau n’est pas ajouté automatiquement. [À décider : limite acceptée ou traitement spécifique]
- CL-13 : Un membre ouvre un brouillon de version pendant qu’un autre le modifie : [À décider] (RG-4)
- CL-14 : La playlist d’une autre organisation intégrée dans une page change de contenu : la page affiche automatiquement la nouvelle version publiée (RG-12).

## Critères d’acceptation

### P1. Créer et publier une playlist

- [ ] Un membre de l’organisation peut créer une playlist avec un titre ; sans titre, l’enregistrement est refusé (RG-7).
- [ ] Il peut ajouter un jeu de données, une API ou une réutilisation publics d’un autre producteur (RG-8).
- [ ] Un objet privé ne peut pas être ajouté (RG-8).
- [ ] Une playlist en brouillon n’est visible ni des visiteurs, ni sur la page d’organisation, ni dans l’API publique (RG-5).
- [ ] Une fois publiée, elle est visible de tous et apparaît sur les fiches des objets qu’elle contient (RG-3, RG-14).
- [ ] Un utilisateur qui n’est pas membre de l’organisation ne peut pas la modifier (RG-2).

### P2. Créer et publier une page

- [ ] La publication est refusée sans titre, URL ou description (RG-10).
- [ ] Le bloc playlist propose toutes les playlists publiées, y compris celles d’autres organisations, et jamais les brouillons (RG-12).
- [ ] Une page publiée est accessible à son URL, présente dans le sitemap et l’API publique (RG-13, RG-15).
- [ ] Une page publiée n’apparaît pas dans la recherche interne (RG-15).

### P3. Mettre en avant sur la page d’organisation

- [ ] Les pages et playlists publiées sont listées sur la page d’organisation ; les brouillons ne le sont pas (RG-5).
- [ ] Un membre peut mettre en avant une page ou une playlist dans la présentation de l’organisation.

### P4. Découvrir une playlist depuis une fiche

- [ ] La fiche d’un objet liste les playlists publiées qui le contiennent, y compris celles d’autres organisations (RG-14).
- [ ] Une playlist en brouillon ou supprimée n’y figure pas (RG-5, RG-17).
- [ ] Une page qui cite l’objet sans passer par une playlist n’y figure pas (décision 8).

### P5. Modifier, dépublier, supprimer

- [ ] La modification d’un contenu publié ne change pas la version en ligne tant que le brouillon de version n’est pas publié (RG-4).
- [ ] La publication du brouillon de version remplace la version en ligne ; son abandon la laisse intacte (RG-4).
- [ ] Un contenu dépublié disparaît pour les visiteurs, du lien inverse et du sitemap (RG-5).
- [ ] Chaque modification apparaît dans l’historique (RG-6).

### P6. Gérer les éléments indisponibles

- [ ] Un objet supprimé ou privé n’est pas affiché aux visiteurs et est signalé aux membres (RG-16).
- [ ] Un objet redevenu public réapparaît sans action (RG-16).
- [ ] Un objet archivé reste affiché avec son badge (RG-16).

## Questions pour le design

- Où se situent la création et la gestion des pages et playlists dans l’espace d’administration de l’organisation ?
- Réutilise-t-on tel quel l’éditeur des pages éditoriales ?
- Comment le bloc playlist s’affiche-t-il : tous les éléments, ou un extrait avec un lien vers la playlist ?
- Comment présenter le lien « Présent dans… » sur une fiche, surtout quand beaucoup de playlists contiennent l’objet ?
- Un ou deux onglets sur la page d’organisation (pages, playlists) ?
- Comment signaler un élément indisponible dans l’édition ?
- Faut-il un aperçu avant publication, et comment distinguer la version en ligne du brouillon de version ?
- Quel nom afficher : playlist, collection, autre ?

## Hypothèses à confirmer

- Les organisations pilotes ont des cas concrets de pages et de playlists à publier dans les premiers mois.
- Les playlists d’organisation peuvent reposer sur l’objet `Topic` existant.
- Les producteurs acceptent de voir leurs objets apparaître dans les playlists d’autres organisations.
- Les blocs existants suffisent à des pages utiles avant l’arrivée des visualisations.
- Sans modèle, les organisations arrivent à composer une page sans accompagnement.

## Questions ouvertes

- Les pages d’organisation reposent-elles sur `Post` (en ouvrant la propriété aux organisations) ou sur un nouvel objet ?
- Comment l’état brouillon d’une playlist s’articule-t-il avec le statut privé existant de `Topic` ?
- Existe-t-il déjà en base des topics appartenant à des organisations, et comment s’affichent-ils une fois la fonctionnalité ouverte ?
- Comment les topics et pages de la plateforme (éditorial data.gouv.fr) cohabitent-ils avec ceux des organisations ?
- Le producteur d’un objet est-il prévenu quand une autre organisation l’ajoute à une playlist ?
- Le signalement existant couvre-t-il les pages et playlists, ou faut-il l’étendre à ces objets ?
- Les sous-pages (déjà possibles pour les pages éditoriales) sont-elles ouvertes aux organisations ?
- Les points d’API des topics peuvent-ils servir aux playlists d’organisation tels quels, et avec quelle rétrocompatibilité ?
- Toutes les questions marquées [À décider] dans les règles et les cas limites.

## Sujets reportés

- Recherche interne des pages et playlists.
- Modèles de page.
- Exposition des pages et playlists aux agents IA.
- Pages privées réservées aux membres.
