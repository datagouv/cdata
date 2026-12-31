<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem to="/design">
        {{ $t('Système de design') }}
      </BreadcrumbItem>
      <BreadcrumbItem to="/design/activities">
        {{ $t('Activités') }}
      </BreadcrumbItem>
    </Breadcrumb>
    <h1 class="mb-1">
      Activités
    </h1>
    <p class="text-gray-medium mb-10 max-w-3xl">
      L’historique des modifications d’un objet dans son administration : qui a modifié quoi, et quand.
      Seules les modifications sont listées (pas les abonnements ni les discussions). Les modifications
      faites d’affilée par une même personne, le même jour et sans pause de plus de deux heures, sont
      regroupées en une seule entrée, et les séances identiques qui se suivent (un robot qui remplace les
      mêmes fichiers chaque matin) en une seule ligne « 12 fois, du … au … », rangée sous le mois de sa
      dernière occurrence. La phrase nomme jusqu’à deux champs modifiés ; la date la suit, en gris,
      relative pendant sept jours (« il y a 3 heures ») puis absolue, la date exacte au survol. Les entrées
      forment une liste ordonnée, du plus récent au plus ancien.
    </p>

    <div class="space-y-12">
      <DocSection
        id="cas"
        title="Cas particuliers"
        description="Données fictives. Une modification récente, datée depuis maintenant (moins de sept jours) ; une séquence d’édition ; une clé d’API qui remplace six fichiers, marquée « via API » et repliée par défaut ; une ressource supprimée, grisée et suivie de « (supprimée depuis) » dans les activités plus anciennes qui la nomment ; un moissonnage ; un compte supprimé ; une ressource ancienne sans titre. Jusqu’à deux champs sont nommés dans la phrase (« a modifié la licence »), au-delà le détail les liste. Les champs qu’un nouveau fichier change d’un coup (URL, somme de contrôle, taille) se lisent « Fichier remplacé »."
      >
        <ol class="space-y-6 p-0 m-0 list-none max-w-3xl">
          <ActivityEntry
            v-for="(group, index) in groups"
            :key="index"
            :group
            :deleted-resources
          />
        </ol>
      </DocSection>

      <DocSection
        id="chargement"
        title="Chargement"
        description="Pendant le chargement de la première page, un squelette de la liste prend sa place, plutôt qu’une animation sur un fond vide : la page ne saute pas quand la liste arrive. Les pages suivantes arrivent sous la liste, avec le compteur « 50 modifications sur 312 » et le bouton ; le focus passe à la première nouvelle entrée."
        :code="`<ActivityListSkeleton />`"
      >
        <div class="max-w-3xl bg-white p-4 sm:p-6">
          <ActivityListSkeleton />
        </div>
      </DocSection>

      <DocSection
        id="reel"
        title="Historiques réels"
        description="Le composant ActivityList tel qu’il est affiché dans l’onglet Activités, filtré sur MODIFICATION_ACTIVITY_KEYS, avec les données de l’API. Chaque jeu de données montre un cas différent. Le compteur dit combien de modifications sont affichées sur le total ; « Afficher plus d’activités » ajoute la suite sous la liste, une séquence coupée entre deux pages se recolle et le focus passe à la première nouvelle entrée."
        :code="`<ActivityList :id=&quot;dataset.id&quot; :keys=&quot;MODIFICATION_ACTIVITY_KEYS&quot; />`"
      >
        <div class="fr-select-group max-w-3xl">
          <label
            class="fr-label"
            for="real-example"
          >
            Jeu de données
            <span class="fr-hint-text">{{ current.hint }}</span>
          </label>
          <select
            id="real-example"
            v-model="currentId"
            class="fr-select"
          >
            <optgroup
              v-for="group in realExampleGroups"
              :key="group"
              :label="group"
            >
              <option
                v-for="example in realExamples.filter(example => example.group === group)"
                :key="example.id"
                :value="example.id"
              >
                {{ example.title }}
              </option>
            </optgroup>
          </select>
        </div>
        <ActivityList
          :id="current.id"
          :key="current.id"
          :keys="MODIFICATION_ACTIVITY_KEYS"
        />
      </DocSection>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ActivityEntry, ActivityList, ActivityListSkeleton, MODIFICATION_ACTIVITY_KEYS } from '@datagouv/components-next'
import type { Activity, ActivityGroup, ActivityKey, UserReference } from '@datagouv/components-next'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import DocSection from '~/design-system/DocSection.vue'

type ActivityActor = Activity['actor']

// Datasets of the demo platform, each chosen for a case the list has to handle.
const realExamples = [
  {
    group: 'Personnes',
    id: '6b24ea93593f9e22603c549e',
    title: 'Réexposition de la liste des entreprises de l’ESS',
    hint: 'Un historique court : création, séquence d’une personne, puis une clé d’API.',
  },
  {
    group: 'Personnes',
    id: '5c3538da9ce2e7459c6d765a',
    title: 'Les bibliothèques des collectivités territoriales',
    hint: 'Une même séquence supprime, ajoute et renomme des ressources.',
  },
  {
    group: 'Personnes',
    id: '697cccbfe6cfee833a09eafd',
    title: 'Données Essentielles du Profil acheteur achatpublic.com',
    hint: 'Un compte qui fait le ménage : des dizaines de ressources supprimées d’un coup, puis un ajout.',
  },
  {
    group: 'Robots',
    id: '5cec026c634f415f64fc9715',
    title: 'Offre NeTEx AEROBUS — Aéroport Paris-Beauvais',
    hint: 'Une clé d’API qui remplace les fichiers plusieurs fois par jour : séquences automatiques repliées, une série répétée sur deux mois.',
  },
  {
    group: 'Robots',
    id: '5eebbc067a14b6fecc9c9976',
    title: 'Répertoire national des certifications professionnelles',
    hint: 'Plus de 19 000 activités : ajouts et suppressions de ressources par une clé d’API.',
  },
  {
    group: 'Robots',
    id: '67f79b112ceb5b1df4c25a8b',
    title: 'Prevair - Prévisions de la qualité de l’air',
    hint: 'Plus de 145 000 activités faites par un compte utilisateur qui sert de robot : sans badge, il se lit comme une personne (à traiter côté back).',
  },
  {
    group: 'Robots',
    id: '5b7ffc618b4c4169d30727e0',
    title: 'Base Sirene des entreprises et de leurs établissements',
    hint: 'Un jeu de données très suivi, mis à jour chaque mois.',
  },
  {
    group: 'Moissonnage',
    id: '673d6157468df310637733e1',
    title: 'Liste des documents d’urbanisme de type PLUi, PLU, CC',
    hint: 'Un moissonnage et des personnes qui modifient les mêmes métadonnées.',
  },
  {
    group: 'Moissonnage',
    id: '67374000ec00afe5cdc40cd3',
    title: 'Zone de développement de l’éolien (ZDE) autorisée',
    hint: 'Un moissonnage qui archive le jeu de données, après des modifications d’un compte « Moissonneur ».',
  },
  {
    group: 'Historique ancien',
    id: '63d8f9d108fb3a1e59b55d93',
    title: 'Évolution du nombre d’enseignants-chercheurs à l’université',
    hint: 'Des suppressions du jeu de données alternées avec des modifications, enregistrées avant le détail des champs.',
  },
  {
    group: 'Historique ancien',
    id: '602e92d5d0dbd9d456156068',
    title: 'Budget Primitif',
    hint: 'Un compte supprimé, des activités de 2021 sans détail des champs modifiés.',
  },
  {
    group: 'Historique ancien',
    id: '5c5473bd8b4c415033fb7218',
    title: 'Données essentielles marchés publics publiées hors profil d’acheteur',
    hint: 'Des modifications de 2019 par un compte supprimé.',
  },
]
const realExampleGroups = [...new Set(realExamples.map(example => example.group))]
const currentId = ref(realExamples[0]!.id)
const current = computed(() => realExamples.find(example => example.id === currentId.value) ?? realExamples[0]!)

function user(id: string, firstName: string, lastName: string): UserReference {
  return { class: 'User', id, first_name: firstName, last_name: lastName, slug: `${firstName}-${lastName}`.toLowerCase(), uri: '', page: '#', avatar: '', avatar_thumbnail: '' } as UserReference
}

const marie = user('6512a0d9e2a1b2c3d4e5f601', 'Marie', 'Dupont')
const karim = user('6512a0d9e2a1b2c3d4e5f602', 'Karim', 'Benali')
const deletedUser = { ...user('6512a0d9e2a1b2c3d4e5f603', 'DELETED', 'DELETED'), slug: 'deleted-6512a0d9e2a1b2c3d4e5f603' }
const token: ActivityActor = { class: 'ApiToken', id: 'token', owner: karim, name: 'Publication mensuelle' }
const harvest: ActivityActor = { class: 'HarvestSource', id: 'harvest', name: 'Catalogue régional' }

function activity(actor: ActivityActor, createdAt: string, key: ActivityKey, more: Partial<Activity> = {}): Activity {
  return {
    id: `${actor.id}-${createdAt}-${key}`,
    actor,
    organization: null,
    related_to: 'Infrastructures de recharge pour véhicules électriques',
    related_to_id: 'dataset',
    related_to_kind: 'Dataset',
    related_to_url: '#',
    created_at: createdAt,
    label: '',
    key,
    icon: '',
    extras: {},
    changes: [],
    ...more,
  }
}

function resource(id: string, title: string) {
  return { extras: { resource_id: id, resource_title: title } }
}

const files = ['StockUniteLegale', 'StockUniteLegaleHistorique', 'StockDoublons', 'StockEtablissement', 'StockEtablissementHistorique', 'StockEtablissementLiensSuccession']

// Dated from now, so that the page always shows how a recent edit reads.
const recent = new Date(Date.now() - 25 * 60 * 1000).toISOString()

const groups: Array<ActivityGroup> = [
  { actor: marie, activities: [activity(marie, recent, 'dataset:updated', { changes: ['license'] })] },
  {
    actor: marie,
    activities: [
      activity(marie, '2026-12-14T15:52:00', 'dataset:updated', { changes: ['description'] }),
      activity(marie, '2026-12-14T15:31:00', 'dataset:resource:updated', { ...resource('csv', 'Export CSV décembre 2026'), changes: ['title', 'description'] }),
      activity(marie, '2026-12-14T15:20:00', 'dataset:resource:added', resource('csv', 'export-csv-decembre-2026.csv')),
      activity(marie, '2026-12-14T15:12:00', 'dataset:updated', { changes: ['tags', 'license', 'spatial.zones'] }),
    ],
  },
  {
    actor: token,
    activities: files.flatMap((name, index) => {
      const minute = String(30 - index * 3).padStart(2, '0')
      return [
        activity(token, `2026-12-01T08:${minute}:30`, 'dataset:resource:updated', { ...resource(name, `Sirene : Fichier ${name} - 01 décembre 2026 (format parquet)`), changes: ['title'] }),
        activity(token, `2026-12-01T08:${minute}:00`, 'dataset:resource:updated', { ...resource(name, `${name.toLowerCase()}.parquet`), changes: ['url', 'title', 'checksum', 'filesize'] }),
      ]
    }),
  },
  { actor: karim, activities: [activity(karim, '2026-11-20T17:46:00', 'dataset:resource:deleted', resource('old', 'Export provisoire novembre 2026'))] },
  { actor: harvest, activities: [activity(harvest, '2026-11-18T03:10:00', 'dataset:updated', { changes: ['frequency', 'temporal_coverage'] })] },
  { actor: karim, activities: [activity(karim, '2026-11-02T10:41:00', 'dataset:resource:updated', { ...resource('old', 'Export provisoire novembre 2026'), changes: ['url', 'filesize'] })] },
  { actor: deletedUser, activities: [activity(deletedUser, '2024-06-18T11:05:00', 'dataset:updated', { changes: ['frequency', 'temporal_coverage'] })] },
  { actor: karim, activities: [activity(karim, '2023-03-01T09:00:00', 'dataset:resource:added', { extras: { resource_id: '5c8f1a2b0e3d' } })] },
  { actor: marie, activities: [activity(marie, '2022-01-14T10:24:00', 'dataset:created')] },
]

const deletedResources = new Set(['old'])
</script>
