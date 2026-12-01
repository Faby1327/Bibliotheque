<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Catalogue</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div v-if="chargement" class="etat">
        <ion-spinner name="crescent" />
        <ion-text color="medium">Chargement du catalogue…</ion-text>
      </div>

      <div v-else-if="erreur" class="etat">
        <ion-text color="danger">{{ erreur }}</ion-text>
        <ion-button @click="charger">Réessayer</ion-button>
      </div>

      <ion-text v-else-if="livres.length === 0" color="medium">
        <p>Aucun livre n’est encore disponible dans le catalogue.</p>
      </ion-text>

      <ion-list v-else>
        <ion-item v-for="livre in livres" :key="livre.id">
          <ion-label>
            <h2>{{ livre.titre }}</h2>
            <p>{{ livre.auteur }} · {{ livre.categorieNom }}</p>
            <p>{{ livre.description }}</p>
            <p>
              {{ livre.exemplairesDisponibles > 0
                ? `${livre.exemplairesDisponibles} exemplaire(s) disponible(s)`
                : 'Aucun exemplaire disponible' }}
            </p>
          </ion-label>
        </ion-item>
      </ion-list>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonText,
  IonSpinner,
  IonButton,
  IonList,
  IonItem,
  IonLabel,
} from '@ionic/vue';
import { chargerCatalogue, type LivreCatalogue } from '@/services/catalogue';

const livres = ref<LivreCatalogue[]>([]);
const chargement = ref(true);
const erreur = ref<string | null>(null);

async function charger(): Promise<void> {
  chargement.value = true;
  erreur.value = null;

  try {
    livres.value = await chargerCatalogue();
  } catch (cause) {
    erreur.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger le catalogue.';
  } finally {
    chargement.value = false;
  }
}

onMounted(charger);
</script>

<style scoped>
.etat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem 1rem;
  text-align: center;
}
</style>
