<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Mon compte</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>Connecté</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <p>{{ utilisateurConnecte?.email }}</p>
          <ion-text v-if="erreur" color="danger"><p>{{ erreur }}</p></ion-text>
          <ion-button expand="block" fill="outline" :disabled="chargement" @click="quitter">
            {{ chargement ? 'Veuillez patienter…' : 'Se déconnecter' }}
          </ion-button>
        </ion-card-content>
      </ion-card>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader,
  IonCardTitle, IonCardContent, IonButton, IonText,
} from '@ionic/vue';
import { useRouter } from 'vue-router';
import { deconnecter, utilisateurConnecte } from '@/services/auth';

const router = useRouter();
const chargement = ref(false);
const erreur = ref<string | null>(null);

async function quitter(): Promise<void> {
  chargement.value = true;
  erreur.value = null;

  try {
    await deconnecter();
    await router.replace('/connexion');
  } catch {
    erreur.value = 'Impossible de fermer la session. Réessaie.';
  } finally {
    chargement.value = false;
  }
}
</script>
