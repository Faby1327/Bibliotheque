<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/menu" text="Menu" />
        </ion-buttons>
        <ion-title>Détail du plat</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div v-if="chargement" class="ion-text-center">
        <ion-spinner />
      </div>

      <ion-text v-else-if="erreur" color="danger">
        <p class="ion-text-center">{{ erreur }}</p>
      </ion-text>

      <ion-card v-else-if="plat">
        <ion-card-header>
          <ion-card-subtitle>{{ plat.categorie?.nom ?? 'Catégorie inconnue' }}</ion-card-subtitle>
          <ion-card-title>{{ plat.nom }}</ion-card-title>
        </ion-card-header>

        <ion-card-content>
          <p>{{ plat.description }}</p>
          <ion-text color="primary">
            <strong>{{ formatAriary(plat.prix) }}</strong>
          </ion-text>
        </ion-card-content>
      </ion-card>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import {
  IonPage, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle,
  IonContent, IonSpinner, IonText, IonCard, IonCardHeader, IonCardSubtitle,
  IonCardTitle, IonCardContent,
} from '@ionic/vue';
import api from '@/services/api';
import { formatAriary } from '@/utils/format';

const route = useRoute();
const plat = ref(null);
const chargement = ref(true);
const erreur = ref(null);

async function charger() {
  try {
    plat.value = await api.getPlat(route.params.id);
  } catch (e) {
    erreur.value = e.statut === 404
      ? "Ce plat n'existe pas."
      : "Impossible de charger le plat.";
  } finally {
    chargement.value = false;
  }
}

onMounted(charger);
</script>
