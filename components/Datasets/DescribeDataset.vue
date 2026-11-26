<template>
  <div class="flex">
    <Sidemenu
      class="w-5/12 hidden lg:block"
      :button-text="$t('Aide')"
      :on-right="true"
      :fixed="true"
      :show-border="false"
    >
      <template #title>
        <span
          class="fr-icon--sm fr-icon-question-line"
          aria-hidden="true"
        />
        {{ $t('Aide') }}
      </template>
      <AccordionGroup :with-icon="true">
        <Accordion
          :id="nameDatasetAccordionId"
          :title="$t('Nommer son jeu de données')"
          :state="accordionState('title')"
        >
          <p class="fr-m-0">
            {{ $t("Le titre de votre jeu de données doit être le plus précis et spécifique possible. ") }} <br>
            {{ $t("Il doit également correspondre au vocabulaire employé par les utilisateurs.") }} <br>
            {{ $t("Ces derniers recherchent les données le plus souvent dans un moteur de recherche.") }}
          </p>
        </Accordion>
        <Accordion
          :id="addAcronymAccordionId"
          :title="$t('Ajouter un sigle au jeu de données')"
          :state="accordionState('acronym')"
        >
          <p class="fr-m-0">
            {{ $t("Vous avez la possibilité d’apposer un sigle à votre jeu de données. Les lettres qui composent ce sigle n’ont pas besoin d’être séparées par des points.") }}
          </p>
        </Accordion>
        <Accordion
          :id="writeAGoodDescriptionAccordionId"
          :title="$t('Écrire une bonne description')"
          :state="accordionState('description')"
        >
          <div class="prose prose-neutral m-0">
            <p class="m-0">
              {{ $t(`La description de votre jeu de données permet aux personnes qui le consultent d’obtenir des informations sur le contenu et la structure des ressources publiées, vous pouvez notamment renseigner :`) }}
            </p>
            <ul class="fr-mt-3v">
              <li>{{ $t("La liste des fichiers mis à disposition ;") }}</li>
              <li>{{ $t("La description du format des fichiers ;") }}</li>
              <li>{{ $t("La fréquence de mise à jour.") }}</li>
            </ul>
            <ul class="fr-mt-3v">
              <li>{{ $t("Les motivations pour la création du jeu de données ;") }}</li>
              <li>{{ $t("La composition du jeu de données ;") }}</li>
              <li>{{ $t("Le processus de collecte des données ;") }}</li>
              <li>{{ $t("Le pré-traitement des données ;") }}</li>
              <li>{{ $t("La diffusion du jeu de données ;") }}</li>
              <li>{{ $t("La maintenance du jeu de données ;") }}</li>
              <li>{{ $t("Les considérations légales et éthiques.") }}</li>
            </ul>
          </div>
        </Accordion>
        <Accordion
          :id="writeAGoodDescriptionShortAccordionId"
          :title="$t('Ecrire une description courte')"
          :state="accordionState('description_short')"
        >
          <div class="prose prose-neutral m-0">
            <p class="m-0">
              {{ $t(`La description courte présente votre jeu de données en une ou deux phrases. Elle aide les utilisateurs à comprendre rapidement ce qu'il contient et améliore sa visibilité dans les recherches.`) }}
            </p>
            <p class="fr-mt-3v font-bold">
              {{ $t("Suggestions automatiques") }}
            </p>
            <p class="m-0">
              {{ $t(`Une première version peut être générée automatiquement si vous avez déjà rempli le titre et une description d'au moins {min} caractères, puis adaptée selon vos besoins.`, { min: AI_SUGGESTION_MIN_DESCRIPTION_LENGTH }) }}
            </p>
            <p class="m-0">
              <CdataLink
                to="https://guides.data.gouv.fr/autres-ressources-utiles/notre-approche-de-lintelligence-artificielle-sur-data.gouv.fr"
                target="_blank"
              >
                {{ $t(`L'IA se base uniquement sur les informations que vous avez fournies et peut parfois se tromper : relisez toujours la proposition avant de valider.`) }}
              </CdataLink>
            </p>
          </div>
        </Accordion>
        <Accordion
          :id="useTagsAccordionId"
          :title="$t('Mettre des mots-clés')"
          :state="accordionState('tags')"
        >
          <div class="prose prose-neutral m-0">
            <p class="m-0">
              {{ $t("Les mots-clés décrivent votre jeu de données et facilitent sa découverte. Ils améliorent son référencement dans le moteur de recherche et aident les utilisateurs à retrouver plus facilement les données qui les intéressent.") }}
            </p>
            <p class="fr-mt-3v font-bold">
              {{ $t("Suggestions automatiques") }}
            </p>
            <p class="m-0">
              {{ $t("Des mots-clés peuvent vous être proposés automatiquement en fonction du contenu de votre jeu de données. Vous pouvez les accepter, les modifier ou les supprimer.") }}
            </p>
            <p class="m-0">
              <CdataLink
                to="https://guides.data.gouv.fr/autres-ressources-utiles/notre-approche-de-lintelligence-artificielle-sur-data.gouv.fr"
                target="_blank"
              >
                {{ $t(`L'IA se base uniquement sur les informations que vous avez fournies et peut parfois se tromper : relisez toujours la proposition avant de valider.`) }}
              </CdataLink>
            </p>
          </div>
        </Accordion>
        <Accordion
          :id="selectLicenseAccordionId"
          :title="$t('Sélectionner une licence')"
          :state="accordionState('license')"
        >
          <p class="fr-m-0">
            {{ $t("Les licences définissent les règles de réutilisation. En choisissant une licence de réutilisation, vous vous assurez que le jeu de données publié sera réutilisé selon les conditions d’usage que vous avez définies.") }}
          </p>
        </Accordion>
        <Accordion
          v-if="form.owned?.organization"
          :id="contactPointAccordionId"
          :title="$t('Définir un point de contact')"
          :state="accordionState('contact_points')"
        >
          <p class="fr-m-0">
            {{ $t("Spécifiez un point de contact, comme un email ou un lien vers un formulaire, pour que les utilisateurs puissent vous joindre en cas de problème ou pour poser des questions.") }}
          </p>
        </Accordion>
        <Accordion
          :id="chooseFrequencyAccordionId"
          :title="$t('Choisir la fréquence de mise à jour')"
          :state="accordionState('frequency')"
        >
          <p class="fr-m-0">
            {{ $t("La fréquence de mise à jour correspond à la fréquence à laquelle vous prévoyez de mettre à jour les données publiées. Cette fréquence de mise à jour reste indicative.") }}
          </p>
        </Accordion>
        <Accordion
          :id="addTemporalCoverageAccordionId"
          :title="$t('Renseigner la couverture temporelle')"
          :state="accordionState('temporal_coverage')"
        >
          <p class="fr-m-0">
            {{ $t("La couverture temporelle indique la portée dans le temps des données publiées.") }} <br>
            {{ $t("Par exemple : de 2012 à 2015.") }}
          </p>
        </Accordion>
        <Accordion
          :id="addSpatialInformationAccordionId"
          :title="$t('Compléter les informations spatiales')"
          :state="accordionState('spatial_granularity')"
        >
          <!-- TODO add spatial zones too -->
          <p class="fr-m-0">
            {{ $t("La granularité spatiale indique le niveau de détail géographique le plus fin que peut couvrir vos données.") }} <br>
            {{ $t("Par exemple : à l’échelle du département ou de la commune.") }}
          </p>
        </Accordion>
      </AccordionGroup>
      <div
        v-if="$slots.aside"
        class="mt-8"
      >
        <slot name="aside" />
      </div>
    </Sidemenu>
    <div class="w-full lg:w-7/12">
      <div class="fr-p-3w bg-white">
        <SimpleBanner
          v-if="type === 'create'"
          type="neutral"
          class="mb-4"
        >
          <template #title>
            {{ $t('Qu’est-ce qu’un jeu de données ?') }}
          </template>
          {{ $t('Sur {site} un jeu de données est un ensemble de fichiers.', { site: config.public.title }) }}
        </SimpleBanner>

        <slot name="top" />

        <RequiredExplanation />
        <fieldset
          v-if="isGlobalAdmin && type === 'update'"
          class="fr-fieldset"
          :disabled="!canEdit"
        >
          <legend
            id="featured-legend"
            class="fr-fieldset__legend"
          >
            <h2 class="text-sm font-bold uppercase mb-3">
              {{ $t("Mis en avant") }}
            </h2>
          </legend>
          <ToggleSwitch
            v-model="form.featured"
            :label="$t('Mettre en avant')"
            @update:model-value="$emit('feature')"
          />
        </fieldset>
        <fieldset
          v-if="type === 'create'"
          class="fr-fieldset"
          aria-labelledby="description-legend"
          :disabled="!canEdit"
        >
          <legend
            id="description-legend"
            class="fr-fieldset__legend"
          >
            <h2 class="text-sm font-bold uppercase mb-3">
              {{ $t("Producteur") }}
            </h2>
          </legend>
          <div class="fr-fieldset__element">
            <ProducerSelect
              v-model="form.owned"
              :label="t(`Vérifiez l'identité avec laquelle vous souhaitez publier`)"
              :required="true"
              :error-text="getFirstError('owned')"
              :warning-text="getFirstWarning('owned')"
              :all="isMeAdmin()"
            />
          </div>
        </fieldset>
        <fieldset
          class="fr-fieldset min-w-0"
          aria-labelledby="description-legend"
          :disabled="!canEdit"
        >
          <legend
            id="description-legend"
            class="fr-fieldset__legend"
          >
            <h2 class="text-sm font-bold uppercase mb-3">
              {{ $t("Description") }}
            </h2>
          </legend>
          <LinkedToAccordion
            class="fr-fieldset__element"
            :accordion="nameDatasetAccordionId"
            @blur="touch('title')"
          >
            <InputGroup
              v-model="form.title"
              class="mb-3"
              :aria-describedby="nameDatasetAccordionId"
              :label="$t('Titre')"
              :required="true"
              :has-error="!!getFirstError('title')"
              :has-warning="!!getFirstWarning('title')"
              :error-text="getFirstError('title')"
            />
            <SimpleBanner
              v-if="getFirstWarning('title')"
              type="warning"
              size="sm"
              appearance="outline"
            >
              {{ getFirstWarning("title") }}
            </SimpleBanner>
          </LinkedToAccordion>
          <LinkedToAccordion
            class="fr-fieldset__element"
            :accordion="addAcronymAccordionId"
            @blur="touch('acronym')"
          >
            <InputGroup
              v-model="form.acronym"
              :label="$t('Acronyme')"
            />
          </LinkedToAccordion>
          <LinkedToAccordion
            class="fr-fieldset__element min-w-0"
            :accordion="writeAGoodDescriptionAccordionId"
          >
            <!-- The markdown editor is a contenteditable, not a form control: the enclosing disabled fieldset does not reach it. -->
            <InputGroup
              v-model="form.description"
              class="mb-3"
              :label="$t('Description')"
              :required="true"
              type="markdown"
              :disabled="!canEdit"
              :has-error="!!getFirstError('description')"
              :has-warning="!!getFirstWarning('description')"
              :error-text="getFirstError('description')"
              @change="touch('description')"
            />
            <SimpleBanner
              v-if="getFirstWarning('description')"
              type="warning"
              size="sm"
              appearance="outline"
            >
              {{ getFirstWarning("description") }}
            </SimpleBanner>
          </LinkedToAccordion>
          <LinkedToAccordion
            class="fr-fieldset__element min-w-0"
            :accordion="writeAGoodDescriptionShortAccordionId"
          >
            <InputGroup
              v-model="form.description_short"
              class="mb-3"
              :label="$t(`Description courte`)"
              :hint-text="$t(`Si ce champ est laissé vide, les ${DESCRIPTION_SHORT_MAX_LENGTH} premiers caractères de votre description seront utilisés.`)"
              :required="false"
              type="textarea"
              :rows="3"
              :has-error="!!getFirstError('description_short')"
              :has-warning="!!getFirstWarning('description_short')"
              :error-text="getFirstError('description_short')"
              @blur="touch('description_short')"
            />
            <SimpleBanner
              v-if="getFirstWarning('description_short')"
              type="warning"
              size="sm"
              appearance="outline"
            >
              {{ getFirstWarning("description_short") }}
            </SimpleBanner>
            <div class="flex items-center gap-4 mt-2 mb-3">
              <Tooltip v-if="!canGenerateDescriptionShort">
                <BrandedButton
                  type="button"
                  color="primary"
                  :disabled="true"
                >
                  <div class="flex items-center space-x-2">
                    <RiSparklingLine
                      class="size-4"
                      aria-hidden="true"
                    />
                    <span>{{ $t('Suggérer une description courte') }}</span>
                  </div>
                </BrandedButton>
                <template #tooltip>
                  {{ $t('Remplissez le titre et une description d\'au moins {min} caractères pour utiliser cette fonctionnalité.', { min: AI_SUGGESTION_MIN_DESCRIPTION_LENGTH }) }}
                </template>
              </Tooltip>
              <BrandedButton
                v-else
                type="button"
                color="primary"
                :icon="RiSparklingLine"
                :loading="isGeneratingDescriptionShort"
                @click="handleAutoCompleteDescriptionShort"
              >
                <template v-if="isGeneratingDescriptionShort">
                  {{ $t('Suggestion en cours...') }}
                </template>
                <template v-else>
                  {{ $t('Suggérer une description courte') }}
                </template>
              </BrandedButton>
              <CdataLink
                v-if="config.public.generateShortDescriptionFeedbackUrl && hasReceivedAiShortDescriptionSuggestion"
                :to="config.public.generateShortDescriptionFeedbackUrl"
                target="_blank"
                class="text-sm text-gray-medium"
              >
                {{ $t('Comment avez-vous trouvé cette suggestion ?') }}
              </CdataLink>
            </div>
            <SimpleBanner
              v-if="descriptionShortGenerationError"
              type="danger"
              role="alert"
              class="mb-4"
            >
              {{ $t("Une erreur est survenue lors de la génération de la description courte. Veuillez réessayer ou signaler le problème.") }}
            </SimpleBanner>
          </LinkedToAccordion>
          <LinkedToAccordion
            class="fr-fieldset__element"
            :accordion="useTagsAccordionId"
            @blur="touch('tags')"
          >
            <TagsSelect
              v-model="form.tags"
              class="mb-3"
              :error-text="getFirstError('tags')"
              :warning-text="getFirstWarning('tags')"
            />
            <div class="flex items-center gap-4 mt-2 mb-3">
              <Tooltip v-if="tagsSuggestionDisabledMessage">
                <BrandedButton
                  type="button"
                  color="primary"
                  :icon="RiSparklingLine"
                  :loading="isGeneratingTags"
                  :disabled="true"
                >
                  {{ $t('Suggérer des mots clés') }}
                </BrandedButton>
                <template #tooltip>
                  {{ tagsSuggestionDisabledMessage }}
                </template>
              </Tooltip>
              <BrandedButton
                v-else
                type="button"
                color="primary"
                :icon="RiSparklingLine"
                :loading="isGeneratingTags"
                @click="handleAutoCompleteTags(MAX_TAGS_NB)"
              >
                <template v-if="isGeneratingTags">
                  {{ $t('Suggestion en cours...') }}
                </template>
                <template v-else>
                  {{ $t('Suggérer des mots clés') }}
                </template>
              </BrandedButton>
              <CdataLink
                v-if="config.public.generateTagsFeedbackUrl && hasReceivedAiTagsSuggestion"
                :to="config.public.generateTagsFeedbackUrl"
                target="_blank"
                class="text-sm text-gray-medium"
              >
                {{ $t('Comment avez-vous trouvé cette suggestion ?') }}
              </CdataLink>
            </div>
            <SimpleBanner
              v-if="tagsGenerationError"
              type="danger"
              role="alert"
              class="mb-4"
            >
              {{ $t("Une erreur est survenue lors de la génération des mots-clés. Veuillez réessayer ou signaler le problème.") }}
            </SimpleBanner>
            <SimpleBanner
              v-if="getFirstWarning('tags')"
              type="warning"
              size="sm"
              appearance="outline"
            >
              {{ getFirstWarning("tags") }}
            </SimpleBanner>
          </LinkedToAccordion>
        </fieldset>
        <fieldset
          class="fr-fieldset"
          aria-labelledby="description-legend"
          :disabled="!canEdit"
        >
          <legend
            id="description-legend"
            class="fr-fieldset__legend"
          >
            <h2 class="text-sm font-bold uppercase mb-0">
              {{ t("Accès") }}
            </h2>
          </legend>

          <LinkedToAccordion
            class="fr-fieldset__element"
            :accordion="accessTypeAccordionId"
            @blur="touch('access_type')"
          >
            <AccessTypeForm
              v-model="form"
              :get-first-warning
              :get-first-error
              disallow-open-with-account
            />
          </LinkedToAccordion>

          <LinkedToAccordion
            v-if="form.access_type === 'open'"
            class="fr-fieldset__element"
            :accordion="selectLicenseAccordionId"
            @blur="touch('license')"
          >
            <SearchableSelect
              v-model="form.license"
              :options="licenses"
              :label="t('Licence')"
              :placeholder="t('Sélectionnez une licence')"
              :display-value="(option) => option.title"
              :multiple="false"
              :group-by="(option) => 'group' in option ? option.group : ''"
              :error-text="getFirstError('license')"
              :warning-text="getFirstWarning('license')"
            >
              <template #option="{ option, active }">
                <div class="w-full">
                  <div class="flex items-center justify-between space-x-2">
                    <div>{{ option.title }}</div>
                    <div
                      v-if="'code' in option && option.code"
                      class="font-mono  px-2 py-1 border border-transparent text-xs"
                      :class="{ 'bg-gray-100': ! active, 'border-white': active }"
                    >
                      {{ option.code }}
                    </div>
                  </div>
                  <div
                    v-if="('recommended' in option && option.recommended) || ('description' in option && option.description)"
                    class="flex items-center justify-between space-x-2"
                    :class="{
                      'text-gray-500': !active,
                    }"
                  >
                    <div
                      v-if="'recommended' in option && option.recommended"
                      class="flex items-center space-x-1"
                    >
                      <RiStarFill
                        class="self-center size-3 "
                        :class="{ 'text-new-primary': !active }"
                        aria-hidden="true"
                      />
                      <span>{{ t('Recommandée') }}</span>
                    </div>
                    <div v-if="'description' in option && option.description">
                      {{ option.description }}
                    </div>
                  </div>
                </div>
              </template>
            </SearchableSelect>
            <SimpleBanner
              v-if="getFirstWarning('license')"
              type="warning"
              size="sm"
              appearance="outline"
            >
              {{ getFirstWarning('license') }}
            </SimpleBanner>
          </LinkedToAccordion>
        </fieldset>
        <fieldset
          v-if="form.owned?.organization"
          class="fr-fieldset"
          aria-labelledby="description-legend"
          :disabled="!canEdit"
        >
          <legend
            id="description-legend"
            class="fr-fieldset__legend"
          >
            <h2 class="text-sm font-bold uppercase mb-0">
              {{ t("Points de contact et attributions") }}
            </h2>
          </legend>
          <LinkedToAccordion
            class="fr-fieldset__element"
            :accordion="contactPointAccordionId"
          >
            <ContactPointSelect
              v-for="(contact_point, index) in form.contact_points"
              :key="contact_point && 'id' in contact_point ? contact_point.id : index"
              v-model="form.contact_points[index]"
              class="pt-3"
              :organization="form.owned?.organization"
            />
            <ContactPointSelect
              v-if="form.contact_points.length === 0"
              v-model="form.contact_points[0]"
              class="pt-3"
              :organization="form.owned?.organization"
            />
            <BrandedButton
              class="mt-4"
              type="button"
              color="secondary"
              size="xs"
              :icon="RiAddLine"
              @click="form.contact_points.push({ ...defaultContactForm })"
            >
              {{ t('Nouvelle attribution') }}
            </BrandedButton>
          </LinkedToAccordion>
        </fieldset>
        <fieldset
          class="fr-fieldset"
          aria-labelledby="time-legend"
          :disabled="!canEdit"
        >
          <legend
            id="time-legend"
            class="fr-fieldset__legend"
          >
            <h2 class="text-sm font-bold uppercase mb-3">
              {{ $t("Temps") }}
            </h2>
          </legend>
          <LinkedToAccordion
            :accordion="chooseFrequencyAccordionId"
            class="fr-fieldset__element"
            @blur="touch('frequency')"
          >
            <SearchableSelect
              v-model="form.frequency"
              class="mb-3"
              :label="$t('Fréquence de mise à jour')"
              :placeholder="$t('Recherchez une fréquence…')"
              :get-option-id="(frequency) => frequency.label"
              :display-value="(frequency) => frequency.label"
              :options="frequencies"
              :group-by="groupFrequency"
              :multiple="false"
              :required="true"
              :error-text="getFirstError('frequency')"
              :warning-text="getFirstWarning('frequency')"
              data-testid="select-frequency"
            />
            <SimpleBanner
              v-if="getFirstWarning('frequency')"
              type="warning"
              size="sm"
              appearance="outline"
            >
              {{ getFirstWarning("frequency") }}
            </SimpleBanner>
          </LinkedToAccordion>
          <LinkedToAccordion
            :accordion="addTemporalCoverageAccordionId"
            class="fr-fieldset__element"
            @blur="touch('temporal_coverage')"
          >
            <p class="!mb-2">
              {{ $t('Couverture temporelle') }}
            </p>
            <div class="grid lg:grid-cols-2 gap-4">
              <InputGroup
                v-model="form.temporal_coverage.start"
                :label="$t('début')"
                type="date"
                :show-label-inside="true"
                :has-error="!!getFirstError('temporal_coverage')"
                :has-warning="!!getFirstWarning('temporal_coverage')"
                :error-text="getFirstError('temporal_coverage')"
              />
              <InputGroup
                v-model="form.temporal_coverage.end"
                :label="$t('fin')"
                type="date"
                :show-label-inside="true"
              />
            </div>
            <SimpleBanner
              v-if="getFirstWarning('temporal_coverage')"
              type="warning"
              size="sm"
              appearance="outline"
            >
              {{ getFirstWarning("temporal_coverage") }}
            </SimpleBanner>
          </LinkedToAccordion>
        </fieldset>
        <fieldset
          class="fr-fieldset"
          aria-labelledby="space-legend"
          :disabled="!canEdit"
        >
          <legend
            id="space-legend"
            class="fr-fieldset__legend"
          >
            <h2 class="text-sm font-bold uppercase mb-3">
              {{ $t("Spatiale") }}
            </h2>
          </legend>
          <LinkedToAccordion
            :accordion="addSpatialInformationAccordionId"
            class="fr-fieldset__element"
            @blur="touch('spatial_zones')"
          >
            <div class="fr-grid-row fr-grid-row--gutters">
              <div class="fr-col-12">
                <div>
                  <SearchableSelect
                    v-model="form.spatial_zones"
                    :label="$t('Couverture spatiale')"
                    :placeholder="$t('Rechercher une couverture spatiale…')"
                    :suggest="suggestSpatial"
                    :multiple="true"
                    class="!mb-0"

                    :error-text="getFirstError('spatial_zones')"
                    :warning-text="getFirstWarning('spatial_zones')"
                  >
                    <template #option="{ option: zone, active }">
                      <div class="w-full">
                        <div class="flex items-center justify-between space-x-2">
                          <div>{{ zone.name }}</div>
                          <div
                            class="font-mono  px-2 py-1 border border-transparent text-xs"
                            :class="{ 'bg-gray-100': ! active, 'border-white': active }"
                          >
                            Insee : {{ zone.code }}
                          </div>
                        </div>
                        <div
                          v-if="getGranularityName(zone)"
                          class="flex items-center justify-between space-x-2"
                          :class="{
                            'text-gray-500': !active,
                          }"
                        >
                          {{ getGranularityName(zone) }}
                        </div>
                      </div>
                    </template>
                  </SearchableSelect>
                  <div
                    v-if="form.spatial_zones.length"
                    class="mt-2 flex flex-wrap gap-2"
                  >
                    <TagComponent
                      v-for="zone in form.spatial_zones"
                      :key="zone.id"
                      dismissible
                      @click="removeZone(zone)"
                    >
                      {{ zone.name }}
                    </TagComponent>
                  </div>
                </div>
              </div>
              <div class="fr-col-12">
                <SearchableSelect
                  v-model="form.spatial_granularity"
                  class="mb-3"
                  :label="$t('Granularité spatiale')"
                  :placeholder="$t('Chercher une granularité…')"
                  :get-option-id="(granularity) => granularity.id"
                  :display-value="(granularity) => granularity.name"
                  :options="granularities ?? []"
                  :multiple="false"

                  :error-text="getFirstError('spatial_granularity')"
                  :warning-text="getFirstWarning('spatial_granularity')"
                >
                  <template #option="{ option: granularity }">
                    {{ granularity.name }}
                  </template>
                </SearchableSelect>
                <SimpleBanner
                  v-if="getFirstWarning('spatial_granularity')"
                  type="warning"
                  size="sm"
                  appearance="outline"
                >
                  {{ getFirstWarning("spatial_granularity") }}
                </SimpleBanner>
              </div>
            </div>
          </LinkedToAccordion>
        </fieldset>
        <BadgeSelect
          v-if="type === 'update'"
          v-model="newBadges"
          entity-type="datasets"
        />
        <div
          class="fr-grid-row"
          :class="{ 'fr-grid-row--right': type === 'update', 'justify-between': type === 'create' }"
        >
          <BrandedButton
            v-if="type === 'create'"
            color="secondary"
            @click="$emit('previous')"
          >
            {{ $t('Précédent') }}
          </BrandedButton>
          <div class="flex items-center gap-3">
            <p
              v-if="!canEdit"
              class="text-sm text-gray-medium m-0"
            >
              {{ readOnlyMessage }}
            </p>
            <BrandedButton
              color="primary"
              :disabled="!canEdit"
              @click="submit"
            >
              {{ submitLabel }}
            </BrandedButton>
          </div>
        </div>
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BrandedButton, Tooltip, AI_SUGGESTION_MIN_DESCRIPTION_LENGTH, DESCRIPTION_SHORT_MAX_LENGTH, DESCRIPTION_MIN_LENGTH, SearchableSelect } from '@datagouv/components-next'
import { SimpleBanner, Tag as TagComponent, type Badge, type License } from '@datagouv/components-next'
import { RiAddLine, RiStarFill, RiSparklingLine } from '@remixicon/vue'
import { computed } from 'vue'
import Accordion from '~/components/Accordion/Accordion.global.vue'
import AccordionGroup from '~/components/Accordion/AccordionGroup.global.vue'
import ToggleSwitch from '~/components/Form/ToggleSwitch.vue'
import ProducerSelect from '~/components/ProducerSelect.vue'
import { humanJoin } from '~/utils/helpers'
import type { DatasetForm, EnrichedLicense, SpatialGranularity, SpatialZone, Tag } from '~/types/types'

const datasetForm = defineModel<DatasetForm>({ required: true })

const props = withDefaults(defineProps<{
  submitLabel: string
  type: 'create' | 'update'
  badges?: Array<Badge>
  canEdit?: boolean
  readOnlyMessage?: string
}>(), {
  canEdit: true,
})
const emit = defineEmits<{
  'badges-change': [badges: Array<Badge>]
  'feature': []
  'previous': []
  'submit': []
}>()

const { t } = useTranslation()
const config = useRuntimeConfig()

const MAX_TAGS_NB = 5

const user = useMe()
const isGlobalAdmin = computed(() => isAdmin(user.value))

const nameDatasetAccordionId = useId()
const addAcronymAccordionId = useId()
const writeAGoodDescriptionAccordionId = useId()
const writeAGoodDescriptionShortAccordionId = useId()
const useTagsAccordionId = useId()
const accessTypeAccordionId = useId()
const selectLicenseAccordionId = useId()
const contactPointAccordionId = useId()
const chooseFrequencyAccordionId = useId()
const addTemporalCoverageAccordionId = useId()
const addSpatialInformationAccordionId = useId()

const isGeneratingDescriptionShort = ref(false)
const descriptionShortGenerationError = ref(false)
const hasReceivedAiShortDescriptionSuggestion = ref(false)

const newBadges = ref(props.badges ?? [])
watch(() => props.badges, (badges) => {
  newBadges.value = badges ?? []
})
watch(newBadges, badges => emit('badges-change', badges))

const { frequencies, groupFrequency } = await useFrequencies()

const { data: allLicenses } = await useAPI<Array<License>>('/api/1/datasets/licenses/', { lazy: true })

// Merge some information between database (all licenses) and config (selectable license, some recommanded, codes…)
// Maybe all these information could be better stored in database too…
const licenses = computed<Array<License | EnrichedLicense>>(() => {
  if (!allLicenses.value) return []

  const licenses: Array<EnrichedLicense> = []
  const licensesChoices = config.public.licenses as unknown as Record<string, Array<{ value: string, recommended?: boolean, code?: string, description?: string }>>
  for (const [group, licensesInGroup] of Object.entries(licensesChoices)) {
    for (const license of licensesInGroup) {
      const found = allLicenses.value.find(({ id }) => license.value === id)
      if (!found) continue
      licenses.push({ ...found, ...license, group })
    }
  }
  return licenses
})

const suggestSpatial = async (query: string): Promise<Array<SpatialZone>> => {
  return await $api<Array<SpatialZone>>('/api/1/spatial/zones/suggest/', {
    query: {
      q: query,
      size: 5,
    },
  })
}

const { data: granularities } = await useAPI<Array<SpatialGranularity>>('/api/1/spatial/granularities/', { lazy: true })
const getGranularityName = (zone: SpatialZone): string | undefined => {
  if (!granularities.value) return ''
  return granularities.value.find(granularity => granularity.id === zone.level)?.name
}

// Track tag sources
const isGeneratingTags = ref(false)
const lastSuggestedTags = ref<Array<Tag>>([])
const tagsGenerationError = ref(false)
const hasReceivedAiTagsSuggestion = ref(false)

const { $api } = useNuxtApp()

const removeZone = (zone: SpatialZone) => {
  form.value.spatial_zones = form.value.spatial_zones.filter(otherZone => otherZone.id !== zone.id)
}

const { form, touch, getFirstError, getFirstWarning, validate } = useForm(datasetForm, {
  owned: [required()],
  title: [required()],
  description: [required()],
  description_short: [maxLength(DESCRIPTION_SHORT_MAX_LENGTH, t(`La {property} ne doit pas dépasser {max} caractères.`, { property: t('description courte'), max: DESCRIPTION_SHORT_MAX_LENGTH }))],
  frequency: [required()],
  private: [],
}, {
  title: [testNotAllowed(config.public.demoServer?.name)],
  description: [minLength(DESCRIPTION_MIN_LENGTH, t(`Il est recommandé d'avoir une {property} d'au moins {min} caractères.`, { property: t('description'), min: DESCRIPTION_MIN_LENGTH }))],
  tags: [required(t('L\'ajout de mots-clés aide à améliorer le référencement de vos données.'))],
  license: [required()],
  frequency: [(f) => {
    if (f && f.id === 'unknown') return t('La fréquence doit être différente d\'inconnue.')
    return null
  }],
  spatial_granularity: [required(t('Vous n\'avez pas spécifié la granularité spatiale.'))],
  temporal_coverage: [required(t('Vous n\'avez pas fourni la couverture temporelle.'))],
})

onMounted(() => {
  if (props.type === 'update') validate()
})

const accordionState = (key: keyof typeof form.value) => {
  if (getFirstError(key)) return 'error'
  if (getFirstWarning(key)) return 'warning'

  return 'default'
}

const hasTitle = computed(() => form.value.title && form.value.title.trim().length > 0)
const hasDescription = computed(() => form.value.description && form.value.description.trim().length > 0)
const hasEnoughDescription = computed(() => form.value.description && form.value.description.trim().length >= AI_SUGGESTION_MIN_DESCRIPTION_LENGTH)
const hasLessThanMaxTags = computed(() => form.value.tags.length < MAX_TAGS_NB)

const canGenerateDescriptionShort = computed(() => {
  return hasTitle.value && hasEnoughDescription.value
})

const tagsSuggestionDisabledMessage = computed(() => {
  if (!hasLessThanMaxTags.value) {
    return t('Vous avez déjà {count} mots-clés. Le maximum recommandé est de {max}.', { count: form.value.tags.length, max: MAX_TAGS_NB })
  }
  const missing = []
  if (!hasTitle.value) {
    missing.push(t('le titre'))
  }
  if (!hasDescription.value) {
    missing.push(t('la description'))
  }
  if (missing.length > 0) {
    return t('Remplissez {fields} pour utiliser cette fonctionnalité.', { fields: humanJoin(missing) })
  }
  if (!hasEnoughDescription.value) {
    return t('Ajoutez une description plus détaillée (au moins {min} caractères) pour obtenir des suggestions pertinentes.', {
      min: AI_SUGGESTION_MIN_DESCRIPTION_LENGTH,
    })
  }
  return ''
})

async function handleAutoCompleteDescriptionShort() {
  try {
    isGeneratingDescriptionShort.value = true
    descriptionShortGenerationError.value = false

    // We call our server-side API route instead of Albert API directly to avoid CORS issues.
    // The Albert API doesn't allow direct requests from browser-side JavaScript.
    // Our server acts as a proxy, keeping the API key secure on the server side.
    const response = await $fetch<{ descriptionShort?: string }>('/nuxt-api/albert/generate-dataset-short-description', {
      method: 'POST',
      body: {
        title: form.value.title,
        description: form.value.description,
        organization: form.value.owned?.organization?.name,
      },
    })

    form.value.description_short = response.descriptionShort || ''
    if (form.value.description_short.trim().length > 0) {
      hasReceivedAiShortDescriptionSuggestion.value = true
    }
  }
  catch (error) {
    console.error('Failed to generate short description:', error)
    descriptionShortGenerationError.value = true
  }
  finally {
    isGeneratingDescriptionShort.value = false
  }
}

async function submit() {
  if (await validate()) {
    emit('submit')
  }
}

async function handleAutoCompleteTags(nbTags: number) {
  if (tagsSuggestionDisabledMessage.value) {
    return
  }

  try {
    isGeneratingTags.value = true
    tagsGenerationError.value = false

    // We call our server-side API route instead of Albert API directly to avoid CORS issues.
    // The Albert API doesn't allow direct requests from browser-side JavaScript.
    // Our server acts as a proxy, keeping the API key secure on the server side.
    const response = await $fetch<{ tags: string[] }>('/nuxt-api/albert/generate-dataset-tags', {
      method: 'POST',
      body: {
        title: form.value.title,
        description: form.value.description,
        organization: form.value.owned?.organization?.name,
        nbTags: nbTags,
      },
    })

    // Remove previously suggested tags and add new ones
    if (response.tags && response.tags.length > 0) {
      // Filter out tags that were the last suggested tags
      let currentTags = form.value.tags
      if (lastSuggestedTags.value.length > 0) {
        currentTags = form.value.tags.filter(tag =>
          !lastSuggestedTags.value.some(lastSuggested => lastSuggested.text === tag.text),
        )
      }

      // Create new suggested tags, filtering out duplicates with existing tags
      const existingTagTexts = currentTags.map(tag => tag.text)
      const newSuggestedTags = response.tags
        .filter(tag => !existingTagTexts.includes(tag))
        .map(tag => ({ text: tag }))

      // Update form with current tags + new suggested tags
      form.value.tags = [...currentTags, ...newSuggestedTags]

      // Update the suggested tags tracking
      lastSuggestedTags.value = newSuggestedTags
      if (newSuggestedTags.length > 0) {
        hasReceivedAiTagsSuggestion.value = true
      }
    }
  }
  catch (error) {
    console.error('Failed to generate tags:', error)
    tagsGenerationError.value = true
  }
  finally {
    isGeneratingTags.value = false
  }
}
</script>
