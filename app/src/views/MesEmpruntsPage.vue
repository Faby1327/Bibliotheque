<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Mes emprunts</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div v-if="chargement" class="etat">
        <ion-spinner name="crescent" />
        <ion-text color="medium">Chargement de vos emprunts…</ion-text>
      </div>

      <div v-else-if="erreur" class="etat">
        <ion-text color="danger">{{ erreur }}</ion-text>
        <ion-button @click="charger">Réessayer</ion-button>
      </div>

      <ion-text v-else-if="emprunts.length === 0" color="medium">
        <p>Vous n’avez pas encore de demande ni d’emprunt.</p>
      </ion-text>

      <ion-list v-else>
        <ion-item v-for="emprunt in emprunts" :key="emprunt.id">
          <ion-label>
            <h2>{{ emprunt.titreLivre }}</h2>
            <p>{{ libelleStatut(emprunt.statut) }}</p>
          </ion-label>
        </ion-item>
      </ion-list>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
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
  onIonViewWillEnter,
} from '@ionic/vue';
import { utilisateurConnecte } from '@/services/auth';
import {
  chargerEmpruntsUtilisateur,
  type EmpruntUtilisateur,
  type StatutEmprunt,
} from '@/services/emprunts';

const emprunts = ref<EmpruntUtilisateur[]>([]);
const chargement = ref(true);
const erreur = ref<string | null>(null);

function libelleStatut(statut: StatutEmprunt): string {
  switch (statut) {
    case 'en_attente':
      return 'Demande en attente';
    case 'refuse':
      return 'Demande refusée';
    case 'en_cours':
      return 'Emprunt en cours';
    case 'retourne':
      return 'Livre retourné';
  }
}

async function charger(): Promise<void> {
  chargement.value = true;
  erreur.value = null;

  try {
    const uid = utilisateurConnecte.value?.uid;
    if (!uid) throw new Error('Connecte-toi pour consulter tes emprunts.');
    emprunts.value = await chargerEmpruntsUtilisateur(uid);
  } catch (cause) {
    erreur.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger tes emprunts.';
  } finally {
    chargement.value = false;
  }
}

onIonViewWillEnter(charger);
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
