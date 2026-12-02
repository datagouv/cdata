<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem to="/design">
        {{ $t('Système de design') }}
      </BreadcrumbItem>
      <BreadcrumbItem to="/design/banners">
        {{ $t('Bannières') }}
      </BreadcrumbItem>
    </Breadcrumb>
    <h1 class="mb-1">
      Bannières
    </h1>
    <p class="text-gray-medium mb-10">
      Signaler une information, une conséquence ou un problème à côté de ce qu’il concerne, et proposer l’action qui va avec.
    </p>

    <DSBannerDoc>
      <section
        id="a-trancher"
        data-testid="banner-open-questions"
      >
        <h2 class="text-xl font-bold mb-1">
          À trancher
        </h2>
        <p class="text-sm max-w-3xl">
          Les questions encore ouvertes sur les bannières, pour en décider ensemble.
        </p>
        <div class="open-questions">
          <div>
            <h3>Encore ouvert</h3>
            <ul>
              <li><strong>Rapport du tableur</strong> : un titre qui sert de dépliant, ou un lien « Voir les erreurs ».</li>
              <li><strong>Provenance</strong> : les liens vers d’autres sites restent dans la bannière pour l’instant.</li>
            </ul>
          </div>
          <div>
            <h3>Décidé</h3>
            <ul>
              <li>Les boutons de bannière sont des <code>secondary</code> teintés de la couleur de la bannière ; en gris dans une bannière désactivée.</li>
              <li>Le verrou du DOI n’est expliqué que dans la bannière du DOI ; la visibilité verrouillée montre l’état, sans action.</li>
              <li>« Non connecté à cartes.gouv.fr » passe en <code>primary</code> ; le transfert, définitif, en <code>warning</code>, avec son avion en papier.</li>
              <li>Le rapport du tableur garde son tableau, avec le bouton toujours dessous (<code>actions-below</code>).</li>
              <li>La réponse de la page support garde son bouton ; la recommandation externe et l’annonce du site restent des bannières <code>primary</code>.</li>
              <li>Le signalement, réservé aux administrateurs du site, reste chargé pour l’instant.</li>
            </ul>
          </div>
          <div>
            <h3>Pour plus tard</h3>
            <ul>
              <li>Découper les bannières en composants distincts (note, fieldset avec action, échec de chargement, bandeau, confirmation destructive, message de champ, état vide).</li>
              <li>Revoir les avertissements sous les champs avec les formulaires.</li>
              <li>Une seule façon de copier une valeur (le DOI, le token).</li>
              <li>Une action « Réessayer » sur les échecs de chargement.</li>
            </ul>
          </div>
        </div>
      </section>
    </DSBannerDoc>
  </div>
</template>

<script setup lang="ts">
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import DSBannerDoc from '~/design-system/BannerDoc.vue'
</script>

<style scoped>
.open-questions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
  gap: calc(var(--spacing) * 6);
  max-width: 64rem;
}
.open-questions h3 {
  margin: 0 0 calc(var(--spacing) * 2);
  font-size: var(--text-lg);
}
.open-questions ul {
  margin: 0;
  padding-left: calc(var(--spacing) * 5);
  font-size: var(--text-sm);
}
.open-questions li + li {
  margin-top: calc(var(--spacing) * 2);
}
</style>
