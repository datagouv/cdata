<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem to="/design">
        {{ t('Système de design') }}
      </BreadcrumbItem>
      <BreadcrumbItem to="/design/metadata">
        {{ t('Métadonnées') }}
      </BreadcrumbItem>
    </Breadcrumb>

    <h1 class="mb-1">
      Métadonnées
    </h1>
    <p class="text-gray-medium mb-6 max-w-3xl">
      Décrire un jeu de données, une ressource, une API, une réutilisation ou une organisation :
      qui la produit, sous quelle licence, quand, où et comment y accéder. Les statistiques,
      les avatars et les téléchargements sont documentés ailleurs.
    </p>

    <nav
      aria-label="Sections de la page"
      class="mb-10 flex flex-wrap gap-x-6 gap-y-2 text-sm"
    >
      <a
        v-for="section in sections"
        :key="section.id"
        :href="`#${section.id}`"
      >{{ section.title }}</a>
    </nav>

    <div class="space-y-14">
      <DocSection
        id="principes"
        title="Principes"
        description="Les mêmes règles s'appliquent à toutes les métadonnées, quel que soit l'objet décrit."
      >
        <div class="overflow-x-auto">
          <table class="text-sm border-collapse">
            <thead>
              <tr class="text-left text-gray-medium">
                <th class="font-normal pr-6 pb-1 whitespace-nowrap">
                  Élément
                </th>
                <th class="font-normal pb-1">
                  Règle
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="rule in principles"
                :key="rule.name"
                class="border-t border-gray-default align-top"
              >
                <td class="pr-6 py-2 whitespace-nowrap font-medium">
                  {{ rule.name }}
                </td>
                <td class="py-2 min-w-64">
                  {{ rule.rule }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection
        id="valeurs-absentes"
        title="Valeurs absentes"
        description="Deux cas différents selon l'endroit. Dans un onglet Informations, une métadonnée non renseignée affiche un tiret (MetadataEmptyValue), lu « Non renseigné » par les lecteurs d'écran : on voit ce qui manque. Une catégorie dont aucune métadonnée n'est renseignée (Temporalité, Couverture spatiale…) n'est pas affichée du tout. Dans les métadonnées latérales, une valeur absente fait disparaître la ligne : pas de tiret."
        :code="codes.empty"
      >
        <div class="grid gap-6 md:grid-cols-2">
          <div>
            <p class="text-xs text-gray-medium mb-3">
              Onglet Informations
            </p>
            <DescriptionList>
              <div>
                <DescriptionListTerm>Fréquence de mise à jour</DescriptionListTerm>
                <DescriptionListDetails>Annuelle</DescriptionListDetails>
              </div>
              <div>
                <DescriptionListTerm>Granularité</DescriptionListTerm>
                <DescriptionListDetails>
                  <MetadataEmptyValue />
                </DescriptionListDetails>
              </div>
            </DescriptionList>
          </div>
          <div>
            <p class="text-xs text-gray-medium mb-3">
              Métadonnées latérales
            </p>
            <DescriptionList class="!grid-cols-1">
              <div>
                <DescriptionListTerm>Fréquence de mise à jour</DescriptionListTerm>
                <DescriptionListDetails>Annuelle</DescriptionListDetails>
              </div>
            </DescriptionList>
          </div>
        </div>
      </DocSection>

      <DocSection
        id="jeu-de-donnees"
        title="Onglet Informations d'un jeu de données"
        description="Sections Informations, Temporalité, Couverture spatiale, Schéma, Intégration et extras, séparées par un filet. L'identifiant vient en premier, suivi de la licence. Données réelles du serveur configuré."
        :code="codes.dataset"
      >
        <LoadingBlock
          :status="datasetStatus"
          :data="dataset"
          class="bg-transparent"
        >
          <template #default="{ data }">
            <div class="divide-y divide-gray-default">
              <DatasetInformationSection :dataset="data">
                <div v-if="data.doi">
                  <DescriptionListTerm>DOI</DescriptionListTerm>
                  <DescriptionListDetails>
                    <TechnicalValue
                      :value="data.doi"
                      :href="`https://doi.org/${data.doi}`"
                      :copy-text="`https://doi.org/${data.doi}`"
                      label="Copier le lien du DOI"
                      copied-label="Lien du DOI copié !"
                    />
                  </DescriptionListDetails>
                </div>
              </DatasetInformationSection>
              <DatasetTemporalitySection :dataset="data" />
              <DatasetSpatialSection :dataset="data">
                <template #map>
                  <span>Géométrie disponible</span>
                </template>
              </DatasetSpatialSection>
              <DatasetSchemaSection :dataset="data" />
              <DatasetEmbedSection :dataset="data" />
              <MetadataExtras
                class="border-b border-gray-default py-4"
                button-text="Voir les extras"
                title-text="Extras du jeu de données"
                :extra="data.extras"
                title-level="h3"
              />
            </div>
          </template>
        </LoadingBlock>
      </DocSection>

      <DocSection
        id="metadonnees-laterales"
        title="Métadonnées latérales"
        description="Colonne affichée à côté de la description sur les fiches de jeu de données, d'API et de réutilisation (384 px à partir de md). Une seule colonne, les lignes absentes disparaissent. Le panneau d'accès et le bouton de demande d'accès viennent à la fin, avant la bannière. Ces exemples réunissent volontairement tous les cas ; les statistiques sont masquées."
        :code="codes.sidebars"
      >
        <div class="grid items-start gap-6 xl:grid-cols-3">
          <article class="min-w-0 border border-gray-default bg-white p-6">
            <h3 class="mt-0 mb-6 border-b border-gray-default pb-4 text-base">
              Jeu de données
            </h3>
            <DatasetSidebar
              v-if="richDataset"
              :dataset="richDataset"
              :show-metrics="false"
            />
          </article>
          <article class="min-w-0 border border-gray-default bg-white p-6">
            <h3 class="mt-0 mb-6 border-b border-gray-default pb-4 text-base">
              API
            </h3>
            <DataserviceSidebar
              v-if="richDataservice"
              :dataservice="richDataservice"
            />
          </article>
          <article class="min-w-0 border border-gray-default bg-white p-6">
            <h3 class="mt-0 mb-6 border-b border-gray-default pb-4 text-base">
              Réutilisation
            </h3>
            <ReuseSidebar
              v-if="richReuse"
              :reuse="richReuse"
              :show-metrics="false"
            />
          </article>
        </div>
        <div class="overflow-x-auto mt-6">
          <table class="text-sm border-collapse">
            <thead>
              <tr class="text-left text-gray-medium">
                <th class="font-normal pr-6 pb-1">
                  Fiche
                </th>
                <th class="font-normal pb-1">
                  Ordre des métadonnées
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="row in sidebarOrder"
                :key="row.object"
                class="border-t border-gray-default align-top"
              >
                <td class="pr-6 py-2 whitespace-nowrap font-medium">
                  {{ row.object }}
                </td>
                <td class="py-2 min-w-64">
                  {{ row.order }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection
        id="ressource"
        title="Métadonnées d'une ressource"
        description="Dans l'accordéon d'une ressource : URL, URL stable, identifiant, somme de contrôle, dates, taille, type, format et extras, sur deux colonnes. Les valeurs techniques sont en police mono avec copie adjacente."
        :code="codes.resource"
      >
        <Metadata :resource="exampleResource" />
      </DocSection>

      <DocSection
        id="organisation"
        title="Onglet Informations d'une organisation"
        description="Informations techniques (identifiant en premier, puis dates) et code d'intégration, dans des accordéons fermés par défaut comme sur la page. Les statistiques, téléchargements et membres sont hors de cette page."
        :code="codes.organization"
      >
        <div
          v-if="organization"
          class="border-x border-gray-default px-6"
        >
          <OrganizationTechnicalSection :organization />
          <OrganizationEmbedSection :organization />
        </div>
      </DocSection>

      <DocSection
        id="copie"
        title="Copie"
        description="CopyButton copie une valeur dans le presse-papiers. Après une copie réussie : coche et confirmation pendant deux secondes, annoncées aux lecteurs d'écran. Choisir la variante selon la place disponible et ce que l'on copie."
        :code="codes.copy"
      >
        <div class="overflow-x-auto">
          <table class="text-sm border-collapse">
            <thead>
              <tr class="text-left text-gray-medium">
                <th class="font-normal pr-6 pb-1">
                  Variante
                </th>
                <th class="font-normal pr-6 pb-1">
                  Exemple
                </th>
                <th class="font-normal pb-1">
                  Usage
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="row in copyVariants"
                :key="row.variant"
                class="border-t border-gray-default align-middle"
              >
                <td class="pr-6 py-3 whitespace-nowrap">
                  <code>{{ row.variant }}</code>
                </td>
                <td class="pr-6 py-3 whitespace-nowrap">
                  <CopyButton
                    :text="row.text"
                    label="Copier l’identifiant"
                    copied-label="Identifiant copié !"
                    :variant="row.variant"
                  >
                    <template v-if="row.variant === 'inline'">
                      {{ row.text }}
                    </template>
                  </CopyButton>
                </td>
                <td class="py-3 min-w-64">
                  {{ row.usage }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="text-sm text-gray-medium mt-4 mb-0">
          <code>hideLabel</code> et <code>iconOnly</code> sont dépréciés : utiliser <code>variant="icon"</code>.
          <code>size="sm"</code> retire le padding pour une icône placée dans une ligne de texte.
        </p>
      </DocSection>

      <DocSection
        id="valeurs-techniques"
        title="Valeurs techniques"
        description="TechnicalValue affiche un identifiant, une URL ou une somme de contrôle en Geist Mono 13/18 : lien éventuel, troncature visuelle si la place manque (la valeur complète reste copiée), copie adjacente."
        :code="codes.technical"
      >
        <DescriptionList>
          <div>
            <DescriptionListTerm>Identifiant</DescriptionListTerm>
            <DescriptionListDetails>
              <TechnicalValue
                value="5c4ae55a634f4117716d5656"
                label="Copier l’identifiant"
                copied-label="Identifiant copié !"
              />
            </DescriptionListDetails>
          </div>
          <div>
            <DescriptionListTerm>URL</DescriptionListTerm>
            <DescriptionListDetails>
              <TechnicalValue
                :value="exampleResource.url"
                :href="exampleResource.url"
                label="Copier l’URL"
                copied-label="URL copiée !"
              />
            </DescriptionListDetails>
          </div>
        </DescriptionList>
      </DocSection>

      <DocSection
        id="qualite"
        title="Qualité des métadonnées"
        description="DatasetQuality et DataserviceQuality fonctionnent de la même façon : score et jauge, icône d'information à gauche qui ouvre le détail des critères. La liste des problèmes n'est plus affichée en dessous (hideWarnings vaut true par défaut)."
        :code="codes.quality"
      >
        <div class="grid gap-6 md:grid-cols-2">
          <div v-if="dataset?.quality">
            <p class="text-xs text-gray-medium mb-3">
              DatasetQuality
            </p>
            <DatasetQuality :quality="dataset.quality" />
          </div>
          <div v-if="dataservice?.quality">
            <p class="text-xs text-gray-medium mb-3">
              DataserviceQuality
            </p>
            <DataserviceQuality :quality="dataservice.quality" />
          </div>
        </div>
      </DocSection>

      <DocSection
        id="producteur"
        title="Producteur et contacts"
        description="OrganizationOwner affiche le logo, le nom et les badges (certifiée, type d'organisation) avec une infobulle ; le logo prend la hauteur du nom et des badges, alignés au milieu. Le nom est en 16 px dans les métadonnées latérales (taille par défaut), en 14 px (sm) ou 12 px (xs) ailleurs. ContactPoint affiche chaque contact avec son rôle et son moyen de contact."
        :code="codes.owner"
      >
        <div class="grid gap-6 md:grid-cols-2">
          <div
            v-if="dataset?.organization"
            class="space-y-4"
          >
            <p class="text-xs text-gray-medium m-0">
              OrganizationOwner (base, sm, xs)
            </p>
            <OrganizationOwner :organization="dataset.organization" />
            <OrganizationOwner
              :organization="dataset.organization"
              name-size="sm"
            />
            <OrganizationOwner
              :organization="dataset.organization"
              name-size="xs"
            />
          </div>
          <div>
            <p class="text-xs text-gray-medium mb-3">
              ContactPoint
            </p>
            <ContactPoint :contact="exampleContact" />
          </div>
        </div>
      </DocSection>

      <DocSection
        id="description-list"
        title="Liste de description"
        description="DescriptionList pose la grille : une colonne sur mobile, deux à partir de sm, 20 px entre les lignes et 24 px entre les colonnes. Chaque paire terme / valeur est dans un div. Pour une colonne unique (panneaux étroits), ajouter la classe !grid-cols-1."
        :code="codes.list"
      >
        <DescriptionList>
          <div>
            <DescriptionListTerm>Producteur</DescriptionListTerm>
            <DescriptionListDetails>Observatoire des territoires</DescriptionListDetails>
          </div>
          <div>
            <DescriptionListTerm>Licence</DescriptionListTerm>
            <DescriptionListDetails>Licence Ouverte 2.0</DescriptionListDetails>
          </div>
          <div>
            <DescriptionListTerm>Dernière mise à jour</DescriptionListTerm>
            <DescriptionListDetails>1 octobre 2026</DescriptionListDetails>
          </div>
          <div>
            <DescriptionListTerm>Fréquence</DescriptionListTerm>
            <DescriptionListDetails>Annuelle</DescriptionListDetails>
          </div>
        </DescriptionList>
      </DocSection>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  CopyButton,
  DataserviceQuality,
  DatasetEmbedSection,
  DatasetInformationSection,
  DatasetQuality,
  DatasetSchemaSection,
  DatasetSpatialSection,
  DatasetTemporalitySection,
  DescriptionListDetails,
  DescriptionListTerm,
  MetadataEmptyValue,
  MetadataExtras,
  LoadingBlock,
  Metadata,
  TechnicalValue,
  type ContactPoint as ContactPointType,
  type CopyButtonVariant,
  type Dataservice,
  type DatasetV2WithFullObject,
  type Organization,
  type Resource,
  type Reuse,
} from '@datagouv/components-next'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ContactPoint from '~/components/ContactPoint.vue'
import DataserviceSidebar from '~/components/Dataservices/DataserviceSidebar.vue'
import DatasetSidebar from '~/components/Datasets/DatasetSidebar.vue'
import OrganizationEmbedSection from '~/components/Organization/OrganizationEmbedSection.vue'
import OrganizationTechnicalSection from '~/components/Organization/OrganizationTechnicalSection.vue'
import ReuseSidebar from '~/components/Reuses/ReuseSidebar.vue'
import DescriptionList from '~/components/DescriptionList/DescriptionList.vue'
import OrganizationOwner from '~/components/OrganizationOwner.vue'
import DocSection from '~/design-system/DocSection.vue'

const { t } = useTranslation()

const sections = [
  { id: 'principes', title: 'Principes' },
  { id: 'valeurs-absentes', title: 'Valeurs absentes' },
  { id: 'jeu-de-donnees', title: 'Jeu de données' },
  { id: 'metadonnees-laterales', title: 'Métadonnées latérales' },
  { id: 'ressource', title: 'Ressource' },
  { id: 'organisation', title: 'Organisation' },
  { id: 'copie', title: 'Copie' },
  { id: 'valeurs-techniques', title: 'Valeurs techniques' },
  { id: 'qualite', title: 'Qualité' },
  { id: 'producteur', title: 'Producteur' },
  { id: 'description-list', title: 'Liste de description' },
]

const principles = [
  { name: 'Titre de section', rule: '14/20 px, graisse 500, capitales, gris foncé (MetadataSection). 32 px au-dessus et en dessous, 24 px avant la liste.' },
  { name: 'Libellé et valeur', rule: '14 px. Libellé gris, valeur noire régulière. Un libellé court et explicite, sans deux-points.' },
  { name: 'Grille', rule: 'Deux colonnes au maximum dans les onglets, une seule dans les métadonnées latérales et les panneaux étroits.' },
  { name: 'Rythme', rule: '20 px entre les lignes, 24 px entre les colonnes.' },
  { name: 'Ordre', rule: 'L\'identifiant en premier, puis la licence, puis le reste du plus utile au plus technique.' },
  { name: 'Données techniques', rule: 'Identifiants, URL, sommes de contrôle : Geist Mono 13/18, chiffres tabulaires, troncature visuelle, copie adjacente (TechnicalValue).' },
  { name: 'Valeur absente', rule: 'Tiret dans les onglets Informations, ligne masquée dans les métadonnées latérales, catégorie masquée si elle est entièrement vide.' },
  { name: 'Actions', rule: 'Liens explicites (« Consulter la documentation technique » plutôt que « ici »), copie adjacente à la valeur, focus visible.' },
  { name: 'Accordéons', rule: 'Fermés par défaut pour les informations secondaires (techniques, intégration, extras), 16 px de padding vertical.' },
]

const sidebarOrder = [
  { object: 'Jeu de données', order: 'Producteur (ou Diffuseur), Contacts (ou Attributions), Licence (si l\'accès est ouvert), Dernière mise à jour, panneau d\'accès (si l\'accès n\'est pas ouvert), statistiques, qualité, labels.' },
  { object: 'API', order: 'Producteur, Contact, panneau d\'accès, URL de base, Limite d\'appels, Taux de disponibilité, documentations métier, technique et machine, qualité, bouton de demande d\'accès.' },
  { object: 'Réutilisation', order: 'Thématique, Type, Mots clés (cliquables), Dernière mise à jour, Date de création, statistiques.' },
]

const copyVariants: Array<{ variant: CopyButtonVariant, text: string, usage: string }> = [
  { variant: 'reveal', text: 'demo-dataset', usage: 'Par défaut. Icône seule au repos, libellé révélé au survol et au focus. À côté d\'une valeur dans une liste de métadonnées.' },
  { variant: 'label', text: 'demo-dataset', usage: 'Libellé toujours visible. Quand la copie est l\'action principale du bloc (code d\'intégration, par exemple).' },
  { variant: 'icon', text: 'demo-dataset', usage: 'Icône seule, libellé en infobulle (tooltip=false si le libellé est déjà visible à côté). Dans les titres, les en-têtes et les barres d\'outils denses.' },
  { variant: 'inline', text: '5c4ae55a634f4117716d5656', usage: 'La valeur elle-même est le bouton, l\'icône apparaît au survol. Pour les valeurs techniques courtes affichées seules (extras).' },
]

const codes = {
  empty: `<DescriptionListDetails>
  <MetadataEmptyValue />
</DescriptionListDetails>`,
  dataset: `<DatasetInformationSection :dataset="dataset" />
<DatasetTemporalitySection :dataset="dataset" />
<DatasetSpatialSection :dataset="dataset" />
<DatasetSchemaSection :dataset="dataset" />
<DatasetEmbedSection :dataset="dataset" />`,
  sidebars: `<DatasetSidebar :dataset="dataset" />
<DataserviceSidebar :dataservice="dataservice" />
<ReuseSidebar :reuse="reuse" />`,
  resource: `<Metadata :resource="resource" />`,
  organization: `<OrganizationTechnicalSection :organization="organization" />
<OrganizationEmbedSection :organization="organization" />`,
  copy: `<CopyButton
  :text="dataset.id"
  :label="t('Copier l’identifiant')"
  :copied-label="t('Identifiant copié !')"
  variant="reveal"
/>`,
  technical: `<TechnicalValue
  :value="resource.url"
  :href="resource.url"
  :label="t('Copier l’URL')"
  :copied-label="t('URL copiée !')"
/>`,
  quality: `<DatasetQuality :quality="dataset.quality" />
<DataserviceQuality :quality="dataservice.quality" />`,
  owner: `<OrganizationOwner :organization="dataset.organization" />
<OrganizationOwner :organization="organization" name-size="xs" />
<ContactPoint :contact="contact" />`,
  list: `<DescriptionList>
  <div>
    <DescriptionListTerm>{{ t('Licence') }}</DescriptionListTerm>
    <DescriptionListDetails>Licence Ouverte 2.0</DescriptionListDetails>
  </div>
</DescriptionList>`,
}

const { data: dataset, status: datasetStatus } = await useAPI<DatasetV2WithFullObject>('/api/2/datasets/repertoire-national-des-elus-1/', {
  headers: { 'X-Get-Datasets-Full-Objects': 'True' },
  lazy: true,
})
const { data: dataservice } = await useAPI<Dataservice>('/api/1/dataservices/api-tabulaire-data-gouv-fr-beta/', { lazy: true })
const { data: reuse } = await useAPI<Reuse>('/api/1/reuses/itineriz-deplacements-professionnels-jop-paris-2024/', { lazy: true })
const { data: organization } = await useAPI<Organization>('/api/1/organizations/sante-publique-france/', { lazy: true })

const richContacts: Array<ContactPointType> = [
  {
    id: 'demo-contact',
    name: 'Équipe des données territoriales',
    email: 'contact@example.org',
    role: 'contact',
  },
  {
    id: 'demo-publisher',
    name: 'Direction de la publication et de la diffusion',
    contact_form: 'https://support.data.gouv.fr/',
    role: 'publisher',
  },
  {
    id: 'demo-rights-holder',
    name: 'Service juridique et droits de réutilisation',
    email: 'droits@example.org',
    role: 'rightsHolder',
  },
]

const richDataset = computed<DatasetV2WithFullObject | null>(() => dataset.value
  ? ({
      ...dataset.value,
      contact_points: richContacts,
      access_type: 'restricted',
      access_audiences: [
        { role: 'local_authority_and_administration', condition: 'yes' },
        { role: 'company_and_association', condition: 'under_condition' },
        { role: 'private', condition: 'no' },
      ],
      access_type_reason_category: null,
      access_type_reason: 'Accès encadré pour protéger les données à caractère personnel.',
      authorization_request_url: 'https://support.data.gouv.fr/',
      harvest: {
        ...(dataset.value.harvest ?? {}),
        remote_url: 'https://data.example.org/datasets/repertoire-national-des-elus',
      },
      quality: {
        all_resources_available: true,
        dataset_description_quality: true,
        has_open_format: true,
        has_resources: true,
        license: true,
        resources_documentation: false,
        score: 0.78,
        spatial: true,
        temporal_coverage: false,
        update_frequency: true,
        update_fulfilled_in_time: false,
      },
    }) as DatasetV2WithFullObject
  : null)

const richDataservice = computed<Dataservice | null>(() => dataservice.value
  ? ({
      ...dataservice.value,
      contact_points: richContacts.slice(0, 2),
      access_type: 'restricted',
      access_audiences: [
        { role: 'local_authority_and_administration', condition: 'yes' },
        { role: 'company_and_association', condition: 'under_condition' },
        { role: 'private', condition: 'no' },
      ],
      access_type_reason_category: null,
      access_type_reason: 'Une habilitation est nécessaire pour utiliser les données détaillées.',
      authorization_request_url: 'https://support.data.gouv.fr/',
      base_api_url: dataservice.value.base_api_url || 'https://tabular-api.data.gouv.fr/api/resources/',
      rate_limiting: '100 requêtes par seconde et par adresse IP',
      rate_limiting_url: 'https://guides.data.gouv.fr/api-de-data.gouv.fr/',
      availability: 99.95,
      business_documentation_url: 'https://guides.data.gouv.fr/',
      technical_documentation_url: 'https://tabular-api.data.gouv.fr/api/doc',
      machine_documentation_url: dataservice.value.machine_documentation_url || 'https://tabular-api.data.gouv.fr/api/openapi.json',
      quality: {
        has_description: true,
        has_machine_documentation: true,
        has_technical_documentation: true,
        has_business_documentation: true,
        has_contact_point: true,
        has_base_api_url: true,
        availability_documented: true,
        rate_limiting_documented: false,
        access_conditions_clear: false,
        score: 0.82,
      },
    }) as Dataservice
  : null)

const richReuse = computed<Reuse | null>(() => reuse.value
  ? ({
      ...reuse.value,
      tags: ['mobilité professionnelle', 'JOP 2024', 'itinéraires', 'livraison', 'Paris'],
    }) as Reuse
  : null)

const exampleContact: ContactPointType = {
  id: 'demo-contact',
  name: 'Équipe des données territoriales',
  email: 'contact@example.org',
  role: 'contact',
}

const exampleResource: Resource = {
  id: 'demo-resource',
  title: 'Population par commune 2025',
  type: 'main',
  checksum: { type: 'sha256', value: 'a1b2c3d4a1b2c3d4a1b2c3d4a1b2c3d4a1b2c3d4a1b2c3d4a1b2c3d4a1b2c3d4' },
  created_at: '2026-01-12T12:00:00+00:00',
  description: null,
  extras: { 'harvest:source_id': 'population-communes-2025' },
  metrics: { views: 0 },
  harvest: null,
  geopf: null,
  filesize: 12384,
  filetype: 'file',
  format: 'csv',
  mime: 'text/csv',
  internal: {},
  last_modified: '2026-10-01T12:00:00+00:00',
  latest: 'https://www.data.gouv.fr/fr/datasets/r/demo-resource',
  preview_url: '',
  schema: null,
  url: 'https://files.example.org/territoires/population-par-commune-2025.csv',
}
</script>
