<template>
  <ion-page>
    <ion-content class="bib-content" :fullscreen="true">
      <div class="hero hero--accueil">
        <div class="marque">
          <ion-icon class="marque-logo" :icon="book" />
          <div class="marque-texte">
            <h1 class="marque-nom">Bibliothèque</h1>
            <p class="marque-slogan">Lire • Découvrir • Apprendre</p>
          </div>
        </div>
        <p class="accroche">Une bibliothèque<br /><span>à portée de main</span></p>
      </div>

      <div class="feuille">
        <div v-if="erreurChargement" class="etat">
          <span class="note--erreur">{{ erreurChargement }}</span>
          <button type="button" class="btn btn--primaire btn--petit" @click="chargerCatalogue">
            Réessayer
          </button>
        </div>
        <div v-else-if="chargement" class="etat">
          <ion-spinner name="crescent" />
          <span>Chargement du catalogue…</span>
        </div>

        <template v-else>
          <div class="recherche">
            <label class="recherche-champ">
              <ion-icon :icon="searchOutline" aria-hidden="true" />
              <input
                v-model="recherche"
                type="search"
                placeholder="Rechercher un livre…"
                aria-label="Rechercher un livre par titre ou auteur"
              />
            </label>
          </div>

          <div class="section-titre">
            <ion-icon :icon="book" />
            <h2>Catégories</h2>
          </div>
          <div class="chips">
            <button
              type="button"
              class="chip"
              :class="{ 'chip--actif': categorieChoisie === null }"
              :aria-pressed="categorieChoisie === null"
              @click="choisirCategorie(null)"
            >
              <ion-icon :icon="gridOutline" />
              Toutes
            </button>
            <button
              v-for="categorie in categories"
              :key="categorie.id"
              type="button"
              class="chip"
              :class="{ 'chip--actif': categorieChoisie === categorie.id }"
              :aria-pressed="categorieChoisie === categorie.id"
              @click="choisirCategorie(categorie.id)"
            >
              <ion-icon :icon="folderOpen" />
              {{ categorie.data().nom }}
            </button>
          </div>

          <div class="section-titre">
            <ion-icon :icon="star" />
            <h2>Livres</h2>
          </div>
          <div v-if="livresFiltres.length > 0" class="grille">
            <article v-for="livre in livresFiltres" :key="livre.id" class="tuile">
              <button
                type="button"
                class="tuile-detail"
                :aria-label="`Voir le détail de ${livre.data().titre}`"
                @click="ouvrirDetail(livre.id, $event)"
              >
                <div v-if="livre.data().couvertureBase64" class="couverture">
                  <img
                    :src="livre.data().couvertureBase64"
                    :alt="`Couverture de ${livre.data().titre}`"
                  />
                </div>
                <div v-else class="couverture" aria-hidden="true">{{ livre.data().titre }}</div>
                <h3 class="tuile-titre">{{ livre.data().titre }}</h3>
                <p class="tuile-auteur">{{ livre.data().auteur }}</p>
                <span class="tuile-pied">
                  <span class="pastille">{{ libelleCategorie(livre.data().categorieId) }}</span>
                  <span class="tuile-icone" aria-hidden="true">
                    <ion-icon :icon="bookOutline" />
                  </span>
                </span>
              </button>
            </article>
          </div>
          <p v-else class="note note--info">
            {{ livres.length === 0
              ? 'Aucun livre dans le catalogue.'
              : 'Aucun livre ne correspond à votre recherche.' }}
          </p>
        </template>
      </div>

      <ion-fab slot="fixed" vertical="bottom" horizontal="end">
        <ion-fab-button
          aria-label="Créer dans le catalogue"
          @click="router.push('/tabs/gestion-catalogue/creer')"
        >
          <ion-icon :icon="add" />
        </ion-fab-button>
      </ion-fab>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  IonPage,
  IonContent,
  IonSpinner,
  IonIcon,
  IonFab,
  IonFabButton,
  onIonViewWillEnter,
} from '@ionic/vue';
import {
  add,
  book,
  bookOutline,
  folderOpen,
  gridOutline,
  searchOutline,
  star,
} from 'ionicons/icons';
import { useRouter } from 'vue-router';
import { chargerCategories, chargerLivres } from '@/services/catalogue';
import type { Categorie, Livre } from '@/models/firestore';
import type { QueryDocumentSnapshot } from 'firebase/firestore';

const router = useRouter();
const categories = ref<QueryDocumentSnapshot<Categorie>[]>([]);
const livres = ref<QueryDocumentSnapshot<Livre>[]>([]);
const chargement = ref(true);
const erreurChargement = ref('');
const recherche = ref('');
const categorieChoisie = ref<string | null>(null);

function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const livresFiltres = computed(() => {
  const terme = normaliser(recherche.value);

  return livres.value.filter((livre) => {
    const donnees = livre.data();
    const correspondCategorie = categorieChoisie.value === null
      || donnees.categorieId === categorieChoisie.value;
    const correspondRecherche = terme === ''
      || normaliser(donnees.titre).includes(terme)
      || normaliser(donnees.auteur).includes(terme);

    return correspondCategorie && correspondRecherche;
  });
});

function choisirCategorie(categorieId: string | null): void {
  categorieChoisie.value = categorieChoisie.value === categorieId ? null : categorieId;
}

const nomsCategories = computed(
  () => new Map(categories.value.map((categorie) => [categorie.id, categorie.data().nom])),
);

function libelleCategorie(categorieId: string): string {
  return nomsCategories.value.get(categorieId) ?? 'Catégorie inconnue';
}

function ouvrirDetail(livreId: string, event: MouseEvent): void {
  if (event.currentTarget instanceof HTMLButtonElement) {
    event.currentTarget.blur();
  }
  void router.push(`/tabs/livres/${livreId}`);
}

async function chargerCatalogue(): Promise<void> {
  chargement.value = true;
  erreurChargement.value = '';

  try {
    const [categoriesChargees, livresCharges] = await Promise.all([
      chargerCategories(),
      chargerLivres(),
    ]);
    categories.value = categoriesChargees;
    livres.value = livresCharges;
  } catch (cause) {
    erreurChargement.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger le catalogue.';
  } finally {
    chargement.value = false;
  }
}

onIonViewWillEnter(chargerCatalogue);
</script>

<style scoped>
.tuile-detail {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
}

.tuile-detail:focus-visible {
  border-radius: 12px;
  outline: 3px solid var(--violet-500);
  outline-offset: 3px;
}

.tuile .couverture img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

ion-fab-button {
  --background: linear-gradient(135deg, #6a55d9, #4a3aa8);
  --box-shadow: 0 8px 18px rgba(74, 58, 168, 0.4);
  --color: #ffffff;
}
</style>
