<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Catalogue</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-button expand="block" @click="router.push('/tabs/gestion-catalogue/creer')">
        Créer
      </ion-button>

      <ion-text v-if="erreurChargement" color="danger">
        <p>{{ erreurChargement }}</p>
        <ion-button fill="outline" @click="chargerCatalogue">Réessayer</ion-button>
      </ion-text>

      <div v-else-if="chargement">
        <ion-spinner name="crescent" />
        <ion-text color="medium">Chargement du catalogue…</ion-text>
      </div>
      <template v-else>
        <ion-list v-if="livres.length > 0">
          <ion-list-header>Livres</ion-list-header>
          <ion-item
            v-for="livre in livres"
            :key="livre.id"
            :router-link="`/tabs/livres/${livre.id}`"
            :detail="true"
          >
            <ion-thumbnail v-if="livre.data().couvertureBase64" slot="start" class="couverture-livre">
              <img
                :src="livre.data().couvertureBase64"
                :alt="`Couverture de ${livre.data().titre}`"
              />
            </ion-thumbnail>
            <ion-label>
              <h2>{{ livre.data().titre }}</h2>
              <p>{{ livre.data().auteur }} · {{ libelleCategorie(livre.data().categorieId) }}</p>
            </ion-label>
          </ion-item>
        </ion-list>
        <ion-text v-else color="medium"><p>Aucun livre dans le catalogue.</p></ion-text>

        <ion-list v-if="categories.length > 0">
          <ion-list-header>Catégories</ion-list-header>
          <ion-item v-for="categorie in categories" :key="categorie.id">
            <ion-label>{{ categorie.data().nom }}</ion-label>
          </ion-item>
        </ion-list>
      </template>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonText,
  IonSpinner,
  IonList,
  IonListHeader,
  IonItem,
  IonLabel,
  IonThumbnail,
  onIonViewWillEnter,
} from '@ionic/vue';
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
.couverture-livre {
  width: 92px;
  height: 128px;
  --size: 128px;
}

.couverture-livre img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
