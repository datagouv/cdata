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
            <dl class="m-0 grid grid-cols-1 gap-y-4 p-0">
              <div>
                <DescriptionListTerm>Fréquence de mise à jour</DescriptionListTerm>
                <DescriptionListDetails>Annuelle</DescriptionListDetails>
              </div>
            </dl>
          </div>
        </div>
      </DocSection>

      <DocSection
        id="jeu-de-donnees"
        title="Onglet Informations d'un jeu de données"
        description="Sections Informations, Temporalité, Couverture spatiale, Schéma, Intégration et extras, séparées par un filet. L'identifiant vient en premier, suivi de la licence. Données réelles du serveur configuré."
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
        description="Colonne affichée à côté de la description sur les fiches de jeu de données, d'API et de réutilisation, montrée ici à sa largeur réelle (384 px au maximum, à partir de md). Une seule colonne, les lignes absentes disparaissent. Le panneau d'accès et le bouton de demande d'accès viennent à la fin, avant la bannière. Ces exemples remplissent toutes les métadonnées possibles. Licence, statistiques, qualité et labels n'existent qu'en accès ouvert, le panneau d'accès et le bouton de demande qu'en accès restreint : le jeu de données a donc deux exemples. Les statistiques sont réelles et disparaissent si l'API de statistiques ne répond pas."
      >
        <div class="flex flex-wrap items-start gap-6">
          <article class="w-full min-w-0 max-w-[384px] border border-gray-default bg-white p-6">
            <h3 class="mt-0 mb-6 border-b border-gray-default pb-4 text-base">
              Jeu de données, accès ouvert
            </h3>
            <DatasetSidebar
              v-if="openDataset"
              :dataset="openDataset"
            />
          </article>
          <article class="w-full min-w-0 max-w-[384px] border border-gray-default bg-white p-6">
            <h3 class="mt-0 mb-6 border-b border-gray-default pb-4 text-base">
              Jeu de données, accès restreint
            </h3>
            <DatasetSidebar
              v-if="richDataset"
              :dataset="richDataset"
              :show-metrics="false"
            />
          </article>
          <article class="w-full min-w-0 max-w-[384px] border border-gray-default bg-white p-6">
            <h3 class="mt-0 mb-6 border-b border-gray-default pb-4 text-base">
              API
            </h3>
            <DataserviceSidebar
              v-if="richDataservice"
              :dataservice="richDataservice"
            />
          </article>
          <article class="w-full min-w-0 max-w-[384px] border border-gray-default bg-white p-6">
            <h3 class="mt-0 mb-6 border-b border-gray-default pb-4 text-base">
              Réutilisation
            </h3>
            <ReuseSidebar
              v-if="richReuse"
              :reuse="richReuse"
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
        description="Dans l'accordéon d'une ressource : identifiant en premier, puis URL, URL stable, somme de contrôle, dates, taille, type, format et extras, sur deux colonnes. Les valeurs techniques sont en police mono ; seules l'URL stable, l'identifiant et la somme de contrôle ont une copie, l'URL du fichier changeant à chaque mise à jour. Les extras sont en texte simple, sélectionnable."
      >
        <Metadata :resource="exampleResource" />
      </DocSection>

      <DocSection
        id="organisation"
        title="Onglet Informations d'une organisation"
        description="Informations techniques (identifiant en premier, puis dates) et code d'intégration, dans des accordéons fermés par défaut comme sur la page. Les statistiques, téléchargements et membres sont hors de cette page."
      >
        <div v-if="organization">
          <OrganizationTechnicalSection :organization />
          <OrganizationEmbedSection :organization />
        </div>
      </DocSection>

      <DocSection
        id="api"
        title="Onglet Informations d'une API"
        description="Informations techniques dans un accordéon fermé par défaut, comme pour une organisation : identifiant en premier, puis dates."
      >
        <DataserviceTechnicalSection
          v-if="dataservice"
          :dataservice
        />
      </DocSection>

      <DocSection
        id="copie"
        title="Copie"
        description="CopyButton copie une valeur dans le presse-papiers. Après une copie réussie : coche et confirmation pendant deux secondes, annoncées aux lecteurs d'écran. Proposer une copie seulement pour une valeur réutilisée ailleurs : identifiants, URL de base d'une API, URL stable et liens de téléchargement, somme de contrôle, lien du DOI, codes d'intégration, token. Pas de copie sur une licence, un lien de documentation, l'URL du fichier d'une ressource (elle change à chaque mise à jour) ni sur les extras. Choisir ensuite la variante selon la place disponible."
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
        description="TechnicalValue affiche un identifiant, une URL ou une somme de contrôle en Geist Mono 13/18 (classe text-technical, variables --text-technical de main.css) : lien éventuel, troncature visuelle si la place manque, copie adjacente seulement si un libellé de copie est fourni. Sans label, la valeur s'affiche sans bouton : l'URL du fichier ci-dessous en est un exemple."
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
        description="OrganizationOwner affiche le logo, le nom et les badges (certifiée, type d'organisation) avec une infobulle ; le logo prend la hauteur du nom et des badges, alignés au milieu. Le nom est en 16 px dans les métadonnées latérales (taille par défaut), en 14 px (sm) ou 12 px (xs) ailleurs. Le nom est un lien noir souligné qui passe en bleu au survol et au focus, du nom comme du logo, comme tous les liens des métadonnées. Un producteur utilisateur (UserOwner) suit la même mise en page, avec un avatar rond. ContactPoint affiche chaque contact avec son rôle et son moyen de contact."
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
          <div
            v-if="userDataset?.owner"
            class="space-y-4"
          >
            <p class="text-xs text-gray-medium m-0">
              UserOwner
            </p>
            <UserOwner :user="userDataset.owner" />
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
        description="DescriptionList pose la grille : une colonne sur mobile, deux à partir de sm, 16 px entre les lignes et 24 px entre les colonnes. Chaque paire terme / valeur est dans un div. Pour une colonne unique (vues latérales, panneaux étroits), utiliser un dl simple sur une colonne avec 16 px entre les lignes, comme les vues latérales : la classe !grid-cols-1 ne suffit pas, la variante sm:grid-cols-2 de DescriptionList l'emporte."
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
      <DocSection
        id="cas-valeurs-absentes"
        title="Cas limite : métadonnées peu renseignées"
        description="Jeu de données sans mots-clés, licence, fréquence, couverture temporelle ni couverture spatiale : tirets dans les sections, catégorie Couverture spatiale masquée. Ressource sans somme de contrôle, taille, type MIME ni extras."
      >
        <div
          v-if="sparseDataset"
          class="divide-y divide-gray-default"
        >
          <DatasetInformationSection :dataset="sparseDataset" />
          <DatasetTemporalitySection :dataset="sparseDataset" />
          <DatasetSpatialSection :dataset="sparseDataset" />
        </div>
        <div class="mt-8 border-t border-gray-default pt-8">
          <Metadata :resource="sparseResource" />
        </div>
      </DocSection>

      <DocSection
        id="cas-laterales-minimales"
        title="Cas limite : métadonnées latérales minimales"
        description="Jeu de données publié par un utilisateur, sans contact ; API sans URL de base, limite d'appels, disponibilité ni documentation ; réutilisation sans mot-clé. Les lignes absentes disparaissent, y compris le taux de disponibilité, les publics éligibles et les mots-clés."
      >
        <div class="flex flex-wrap items-start gap-6">
          <article class="w-full min-w-0 max-w-[384px] border border-gray-default bg-white p-6">
            <h3 class="mt-0 mb-6 border-b border-gray-default pb-4 text-base">
              Jeu de données
            </h3>
            <DatasetSidebar
              v-if="userDataset"
              :dataset="userDataset"
              :show-metrics="false"
            />
          </article>
          <article class="w-full min-w-0 max-w-[384px] border border-gray-default bg-white p-6">
            <h3 class="mt-0 mb-6 border-b border-gray-default pb-4 text-base">
              API
            </h3>
            <DataserviceSidebar
              v-if="sparseDataservice"
              :dataservice="sparseDataservice"
            />
          </article>
          <article class="w-full min-w-0 max-w-[384px] border border-gray-default bg-white p-6">
            <h3 class="mt-0 mb-6 border-b border-gray-default pb-4 text-base">
              Réutilisation
            </h3>
            <ReuseSidebar
              v-if="sparseReuse"
              :reuse="sparseReuse"
              :show-metrics="false"
            />
          </article>
        </div>
      </DocSection>

      <DocSection
        id="cas-valeurs-longues"
        title="Cas limite : valeurs longues dans une colonne étroite"
        description="Colonne de 343 px, la largeur utile d'un écran de 375 px. Mots-clés, licence, URL et sommes de contrôle restent sur une ligne et sont tronqués s'ils ne rentrent pas (la valeur complète reste copiée et lisible au survol) ; les noms de producteur et de contact reviennent à la ligne. Aucun débordement horizontal."
      >
        <div class="max-w-[343px] border border-dashed border-gray-default p-4">
          <dl class="m-0 grid grid-cols-1 gap-y-4 p-0">
            <div v-if="longOrganization">
              <DescriptionListTerm>Producteur</DescriptionListTerm>
              <DescriptionListDetails>
                <OrganizationOwner :organization="longOrganization" />
              </DescriptionListDetails>
            </div>
            <div>
              <DescriptionListTerm>Contacts</DescriptionListTerm>
              <DescriptionListDetails>
                <ContactPoint :contact="longContact" />
              </DescriptionListDetails>
            </div>
            <div>
              <DescriptionListTerm>Mots-clés</DescriptionListTerm>
              <DescriptionListDetails class="flex flex-wrap gap-2">
                <Tag
                  v-for="tag in longTags"
                  :key="tag"
                  to="#cas-valeurs-longues"
                >
                  {{ tag }}
                </Tag>
              </DescriptionListDetails>
            </div>
            <div>
              <DescriptionListTerm>Licence</DescriptionListTerm>
              <DescriptionListDetails>
                <TechnicalValue
                  value="Licence Ouverte / Open Licence version 2.0 avec mention obligatoire de la source et de la date"
                  href="https://www.etalab.gouv.fr/licence-ouverte-open-licence/"
                  label="Copier la licence"
                  copied-label="Licence copiée !"
                />
              </DescriptionListDetails>
            </div>
            <div>
              <DescriptionListTerm>URL</DescriptionListTerm>
              <DescriptionListDetails>
                <TechnicalValue
                  :value="longUrl"
                  :href="longUrl"
                  label="Copier l’URL"
                  copied-label="URL copiée !"
                />
              </DescriptionListDetails>
            </div>
            <div>
              <DescriptionListTerm>Somme de contrôle</DescriptionListTerm>
              <DescriptionListDetails>
                <TechnicalValue
                  value="sha256:a1b2c3d4a1b2c3d4a1b2c3d4a1b2c3d4a1b2c3d4a1b2c3d4a1b2c3d4a1b2c3d4"
                  label="Copier la somme de contrôle"
                  copied-label="Somme de contrôle copiée !"
                />
              </DescriptionListDetails>
            </div>
          </dl>
        </div>
      </DocSection>

      <section
        id="bonnes-pratiques"
        class="scroll-mt-4"
      >
        <h2 class="text-xl font-bold mb-4">
          <a
            href="#bonnes-pratiques"
            class="bg-none text-inherit no-underline hover:underline"
          >Bonnes pratiques</a>
        </h2>
        <ul class="space-y-3 text-sm max-w-3xl list-disc pl-5">
          <li
            v-for="(practice, index) in practices"
            :key="index"
          >
            {{ practice }}
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { CopyButton, DataserviceQuality, DatasetEmbedSection, DatasetInformationSection, DatasetQuality, DatasetSchemaSection, DatasetSpatialSection, DatasetTemporalitySection, DescriptionList, DescriptionListDetails, DescriptionListTerm, LoadingBlock, Metadata, MetadataEmptyValue, MetadataExtras, Tag, TechnicalValue, type ContactPoint as ContactPointType, type CopyButtonVariant, type Dataservice, type DatasetV2WithFullObject, type Organization, type Resource, type Reuse } from '@datagouv/components-next'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ContactPoint from '~/components/ContactPoint.vue'
import DataserviceSidebar from '~/components/Dataservices/DataserviceSidebar.vue'
import DataserviceTechnicalSection from '~/components/Dataservices/DataserviceTechnicalSection.vue'
import DatasetSidebar from '~/components/Datasets/DatasetSidebar.vue'
import OrganizationEmbedSection from '~/components/Organization/OrganizationEmbedSection.vue'
import OrganizationTechnicalSection from '~/components/Organization/OrganizationTechnicalSection.vue'
import ReuseSidebar from '~/components/Reuses/ReuseSidebar.vue'
import OrganizationOwner from '~/components/OrganizationOwner.vue'
import UserOwner from '~/components/UserOwner.vue'
import DocSection from '~/design-system/DocSection.vue'

const { t } = useTranslation()

const sections = [
  { id: 'principes', title: 'Principes' },
  { id: 'valeurs-absentes', title: 'Valeurs absentes' },
  { id: 'jeu-de-donnees', title: 'Jeu de données' },
  { id: 'metadonnees-laterales', title: 'Métadonnées latérales' },
  { id: 'ressource', title: 'Ressource' },
  { id: 'organisation', title: 'Organisation' },
  { id: 'api', title: 'API' },
  { id: 'copie', title: 'Copie' },
  { id: 'valeurs-techniques', title: 'Valeurs techniques' },
  { id: 'qualite', title: 'Qualité' },
  { id: 'producteur', title: 'Producteur' },
  { id: 'description-list', title: 'Liste de description' },
  { id: 'cas-valeurs-absentes', title: 'Cas limites' },
  { id: 'bonnes-pratiques', title: 'Bonnes pratiques' },
]

const principles = [
  { name: 'Titre de section', rule: '14/20 px, graisse 500, capitales, gris foncé (MetadataSection). 32 px au-dessus et en dessous, 24 px avant la liste.' },
  { name: 'Libellé et valeur', rule: '14 px. Libellé gris, valeur noire régulière. Un libellé court et explicite, sans deux-points.' },
  { name: 'Grille', rule: 'Deux colonnes au maximum dans les onglets, une seule dans les métadonnées latérales et les panneaux étroits.' },
  { name: 'Rythme', rule: '16 px entre les lignes partout (onglets, vues latérales, ressource, extras), 24 px entre les colonnes.' },
  { name: 'Ordre', rule: 'L\'identifiant toujours en premier (jeu de données, ressource, API, organisation), puis la licence, puis le reste du plus utile au plus technique.' },
  { name: 'Données techniques', rule: 'Identifiants, URL, sommes de contrôle : Geist Mono 13/18 (text-technical), chiffres tabulaires, troncature visuelle, copie adjacente quand la valeur est réutilisée ailleurs (TechnicalValue).' },
  { name: 'Valeur absente', rule: 'Tiret dans les onglets Informations, ligne masquée dans les métadonnées latérales, catégorie masquée si elle est entièrement vide. Seul l\'accès garde une valeur (« Non spécifié »), car son absence est une information.' },
  { name: 'Liens', rule: 'Texte noir (gray-title), souligné de 1 px à 3 px du texte, bleu (new-primary) au survol et au focus. Même règle pour le producteur, les contacts, la licence, les documentations et les valeurs techniques avec lien.' },
  { name: 'Actions', rule: 'Liens explicites (« Consulter la documentation technique » plutôt que « ici »), ouverts dans l\'onglet courant, copie seulement pour une valeur réutilisée ailleurs, focus visible.' },
  { name: 'Accordéons', rule: 'Fermés par défaut pour les informations secondaires (techniques, intégration, extras), 16 px de padding vertical.' },
]

const sidebarOrder = [
  { object: 'Jeu de données', order: 'Producteur (ou Diffuseur), Contacts (ou Attributions), Licence (si l\'accès est ouvert), Dernière mise à jour, panneau d\'accès (si l\'accès n\'est pas ouvert), statistiques, qualité et labels (si l\'accès est ouvert), bouton de demande d\'accès (si l\'accès n\'est pas ouvert), puis les bannières : avertissement sur la qualité, portail externe, Point d\'Accès National, ecologie.data.gouv.fr.' },
  { object: 'API', order: 'Producteur, Contact, panneau d\'accès, URL de base, Limite d\'appels, Taux de disponibilité, documentations métier, technique et machine, qualité, bouton de demande d\'accès.' },
  { object: 'Réutilisation', order: 'Thématique, Type, Mots-clés (cliquables), Dernière mise à jour, Date de création, statistiques.' },
]

const copyVariants: Array<{ variant: CopyButtonVariant, text: string, usage: string }> = [
  { variant: 'reveal', text: 'demo-dataset', usage: 'Par défaut. Icône seule au repos, libellé révélé au survol et au focus. À côté d\'une valeur dans une liste de métadonnées.' },
  { variant: 'label', text: 'demo-dataset', usage: 'Libellé toujours visible. Quand la copie est l\'action principale du bloc (code d\'intégration, par exemple).' },
  { variant: 'icon', text: 'demo-dataset', usage: 'Icône seule, libellé en infobulle (tooltip=false si le libellé est déjà visible à côté). Dans les titres, les en-têtes et les barres d\'outils denses.' },
  { variant: 'inline', text: '5c4ae55a634f4117716d5656', usage: 'La valeur elle-même est le bouton, l\'icône apparaît au survol. Pour une valeur technique courte affichée seule, sans lien.' },
]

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

const richDatasetQuality = {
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
}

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
      quality: richDatasetQuality,
    }) as DatasetV2WithFullObject
  : null)

// Open access: everything that only exists in open access (license, statistics, quality, labels)
// and every banner (harvested from a CSW-ISO-19139 portal, so the quality warning shows too).
const openDataset = computed<DatasetV2WithFullObject | null>(() => dataset.value
  ? ({
      ...dataset.value,
      contact_points: richContacts,
      access_type: 'open',
      badges: [{ kind: 'hvd' }, { kind: 'spd' }, { kind: 'inspire' }],
      harvest: {
        ...(dataset.value.harvest ?? {}),
        backend: 'CSW-ISO-19139',
        remote_url: 'https://data.example.org/datasets/repertoire-national-des-elus',
      },
      extras: {
        ...dataset.value.extras,
        'transport:url': 'https://transport.data.gouv.fr/',
        'ecologie:universe': true,
      },
      quality: richDatasetQuality,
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
const practices = [
  'Mettre l\'identifiant en premier, puis la licence, puis le reste du plus utile au plus technique. Garder le même ordre d\'un objet à l\'autre : un utilisateur qui a appris où trouver la licence d\'un jeu de données la cherche au même endroit sur une API.',
  'Utiliser les composants partagés (DatasetSidebar, DataserviceSidebar, ReuseSidebar, sections d\'informations techniques) plutôt que recomposer une liste dans la page : la page de design et les fiches affichent alors le même composant et ne peuvent pas diverger.',
  'Dans un onglet Informations, afficher un tiret (MetadataEmptyValue) pour une métadonnée non renseignée : on voit ce qui manque. Masquer une catégorie entière si aucune de ses métadonnées n\'est renseignée. Dans les métadonnées latérales, masquer la ligne : la colonne doit rester courte.',
  'Ne pas inventer de valeur par défaut (« Inconnu », « 0 », « Aucune ») quand la donnée est absente : un zéro et une absence ne disent pas la même chose. Seule exception : le type d\'accès, toujours affiché (« Non spécifié »), car son absence est une information.',
  'Afficher identifiants, URL et sommes de contrôle avec TechnicalValue : police mono, troncature sur une ligne, valeur complète copiée et lisible au survol. Ne jamais couper une valeur technique en plein milieu sur deux lignes, elle ne serait plus recopiable à la main.',
  'Proposer une copie seulement pour une valeur qui sert ailleurs (collée dans un script, un appel d\'API, une citation, un message au support) et qui est pénible à recopier : identifiants, URL de base d\'une API, URL stable et liens de téléchargement, somme de contrôle, lien du DOI, codes d\'intégration, token. Pas de copie sur une valeur faite pour être lue (nom d\'une licence, dates, tailles, formats), sur un lien à suivre (documentation, limites d\'appels), sur une valeur qui ne doit pas être réutilisée (URL du fichier d\'une ressource, qui change à chaque mise à jour : copier l\'URL stable) ni sur des valeurs hétérogènes comme les extras, laissées en texte sélectionnable.',
  'Placer la copie à côté de la valeur copiée, avec un libellé qui nomme l\'objet (« Copier l\'identifiant », « Copier le lien du DOI ») et une confirmation qui reprend les mêmes mots (« Identifiant copié ! »).',
  'Libellés courts, sans deux-points, avec une majuscule en début, et le même libellé pour la même donnée sur tous les objets : « Mots-clés », « Date de création », « Dernière mise à jour », « Somme de contrôle » (le type, sha256 par exemple, va dans la valeur). Une date se lit en toutes lettres (« 1 octobre 2026 »), pas en format technique.',
  'Liens explicites : « Consulter la documentation technique » plutôt que « ici » ou une URL nue.',
  'Pas de nouvel onglet dans les métadonnées (ni target="_blank", ni new-tab), même pour un lien externe comme une documentation, un contact, un schéma ou une demande d\'accès : c\'est à l\'utilisateur de choisir d\'ouvrir un nouvel onglet, et le bouton Retour doit le ramener à la fiche. L\'ouverture dans un nouvel onglet est réservée aux liens qui feraient sinon quitter un formulaire en cours de saisie ou l\'administration, et donc perdre un travail non enregistré ; elle passe alors par new-tab, qui l\'annonce par une icône et la mention « nouvel onglet ».',
  'Deux colonnes au maximum dans un onglet, une seule dans une colonne latérale ou un panneau étroit. Chaque paire terme / valeur dans son propre div, pour que la grille et les lecteurs d\'écran gardent les paires ensemble.',
  'Mettre dans un accordéon fermé ce qui sert rarement (informations techniques, intégration, extras), pas les informations attendues en premier comme le producteur ou la licence.',
]

const sparseDataset = computed<DatasetV2WithFullObject | null>(() => dataset.value
  ? ({
      ...dataset.value,
      tags: [],
      license: null,
      frequency: null,
      frequency_date: null,
      temporal_coverage: null,
      last_update: null,
      spatial: null,
    }) as unknown as DatasetV2WithFullObject
  : null)

const userDataset = computed<DatasetV2WithFullObject | null>(() => dataset.value
  ? ({
      ...dataset.value,
      organization: null,
      // A real user when the demo reuse has one, so the avatar loads; otherwise a fictitious one.
      owner: reuse.value?.owner ?? {
        id: 'demo-user',
        slug: 'camille-martin',
        first_name: 'Camille',
        last_name: 'Martin',
        page: 'https://www.data.gouv.fr/users/camille-martin/',
        uri: '',
        // Fictitious user: an inline picture, the API has no avatar for this identifier.
        avatar: 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 56 56%27%3E%3Crect width=%2756%27 height=%2756%27 fill=%27%23e8edff%27/%3E%3Ctext x=%2728%27 y=%2735%27 font-family=%27Marianne,Arial%27 font-size=%2720%27 text-anchor=%27middle%27 fill=%27%23000091%27%3ECM%3C/text%3E%3C/svg%3E',
        avatar_thumbnail: 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 56 56%27%3E%3Crect width=%2756%27 height=%2756%27 fill=%27%23e8edff%27/%3E%3Ctext x=%2728%27 y=%2735%27 font-family=%27Marianne,Arial%27 font-size=%2720%27 text-anchor=%27middle%27 fill=%27%23000091%27%3ECM%3C/text%3E%3C/svg%3E',
      },
      contact_points: [],
      access_type: 'open',
      badges: [],
    }) as unknown as DatasetV2WithFullObject
  : null)

const sparseDataservice = computed<Dataservice | null>(() => dataservice.value
  ? ({
      ...dataservice.value,
      contact_points: [],
      access_type: 'open',
      base_api_url: null,
      rate_limiting: '',
      rate_limiting_url: null,
      availability: null,
      business_documentation_url: null,
      technical_documentation_url: null,
      machine_documentation_url: null,
    }) as unknown as Dataservice
  : null)

const sparseReuse = computed<Reuse | null>(() => reuse.value
  ? ({ ...reuse.value, tags: [] }) as Reuse
  : null)

const longOrganization = computed<Organization | null>(() => dataset.value?.organization
  ? ({
      ...dataset.value.organization,
      name: 'Direction interministérielle du numérique et du système d\'information et de communication de l\'État',
      logo: '',
      logo_thumbnail: '',
    }) as unknown as Organization
  : null)

const longContact: ContactPointType = {
  id: 'demo-long-contact',
  name: 'Bureau de la diffusion des données statistiques territoriales et des référentiels géographiques',
  email: 'bureau.diffusion.donnees.territoriales@example.org',
  role: 'contact',
}

const longTags = ['membre-de-lassemblee-des-francais-de-letranger-et-des-conseillers-consulaires', 'elus', 'conseillers-departementaux', 'repertoire-national-des-elus-municipaux-et-communautaires']

const longUrl = 'https://files.example.org/territoires/2026/population-legale-par-commune-et-arrondissement-municipal-millesime-2023.csv'

const sparseResource: Resource = {
  id: 'demo-sparse-resource',
  title: 'Fichier sans métadonnées',
  type: 'documentation',
  checksum: null,
  created_at: '2026-01-12T12:00:00+00:00',
  description: null,
  extras: {},
  metrics: { views: 0 },
  harvest: null,
  geopf: null,
  filesize: null,
  filetype: 'remote',
  format: 'pdf',
  mime: null,
  internal: {},
  last_modified: '2026-01-12T12:00:00+00:00',
  latest: 'https://www.data.gouv.fr/fr/datasets/r/demo-sparse-resource',
  preview_url: '',
  schema: null,
  url: 'https://example.org/documentation.pdf',
} as unknown as Resource
</script>
