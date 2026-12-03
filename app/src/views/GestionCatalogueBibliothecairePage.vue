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
          <div class="section-titre">
            <ion-icon :icon="star" />
            <h2>Livres</h2>
          </div>
          <div v-if="livres.length > 0" class="grille">
            <article v-for="livre in livres" :key="livre.id" class="tuile">
              <button
                type="button"
                class="tuile-detail"
                :aria-label="`Voir le détail de ${livre.data().titre}`"
                @click="ouvrirDetail(livre.id)"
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
          <p v-else class="note note--info">Aucun livre dans le catalogue.</p>

          <template v-if="categories.length > 0">
            <div class="section-titre">
              <ion-icon :icon="book" />
              <h2>Catégories</h2>
            </div>
            <div class="chips">
              <span v-for="categorie in categories" :key="categorie.id" class="chip">
                <ion-icon :icon="folderOpen" />
                {{ categorie.data().nom }}
              </span>
            </div>
          </template>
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
import { add, book, bookOutline, folderOpen, star } from 'ionicons/icons';
import { useRouter } from 'vue-router';
import { chargerCategories, chargerLivres } from '@/services/catalogue';
import type { Categorie, Livre } from '@/models/firestore';
import type { QueryDocumentSnapshot } from 'firebase/firestore';

const router = useRouter();
const categories = ref<QueryDocumentSnapshot<Categorie>[]>([]);
const livres = ref<QueryDocumentSnapshot<Livre>[]>([]);
const chargement = ref(true);
const erreurChargement = ref('');

const nomsCategories = computed(
  () => new Map(categories.value.map((categorie) => [categorie.id, categorie.data().nom])),
);

function libelleCategorie(categorieId: string): string {
  return nomsCategories.value.get(categorieId) ?? 'Catégorie inconnue';
}

function ouvrirDetail(livreId: string): void {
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
