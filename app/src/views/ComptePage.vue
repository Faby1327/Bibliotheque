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
          <p v-if="role === 'bibliothecaire'">Rôle : bibliothécaire</p>
          <p v-else-if="role === 'membre'">Rôle : membre</p>
          <ion-text v-if="erreurProfil" color="danger"><p>{{ erreurProfil }}</p></ion-text>
          <form v-if="role === 'membre'" class="profil-form" @submit.prevent="enregistrerNom">
            <ion-input
              v-model="nomUtilisateur"
              label="Nom d’affichage"
              label-placement="stacked"
              autocomplete="name"
              :maxlength="60"
              required
            />
            <ion-text v-if="messageNom" color="success"><p>{{ messageNom }}</p></ion-text>
            <ion-text v-if="erreurNom" color="danger"><p>{{ erreurNom }}</p></ion-text>
            <ion-button
              expand="block"
              type="submit"
              :disabled="chargementProfil || enregistrementNom || !nomUtilisateur.trim() || nomUtilisateur.trim() === nomInitial"
            >
              {{ enregistrementNom ? 'Enregistrement…' : 'Enregistrer le nom' }}
            </ion-button>
          </form>
          <ion-button
            v-if="role === 'bibliothecaire'"
            expand="block"
            @click="router.push('/tabs/gestion')"
          >
            Gestion de la bibliothèque
          </ion-button>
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
import { onMounted, ref } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader,
  IonCardTitle, IonCardContent, IonButton, IonInput, IonText,
} from '@ionic/vue';
import { useRouter } from 'vue-router';
import { deconnecter, utilisateurConnecte } from '@/services/auth';
import { enregistrerNomUtilisateur, lireProfilUtilisateur } from '@/services/profil';
import type { RoleUtilisateur } from '@/models/firestore';

const router = useRouter();
const chargement = ref(false);
const erreur = ref<string | null>(null);
const role = ref<RoleUtilisateur | null>(null);
const chargementProfil = ref(true);
const erreurProfil = ref<string | null>(null);
const nomUtilisateur = ref('');
const nomInitial = ref('');
const enregistrementNom = ref(false);
const messageNom = ref('');
const erreurNom = ref('');

onMounted(async () => {
  const uid = utilisateurConnecte.value?.uid;
  if (!uid) {
    chargementProfil.value = false;
    return;
  }

  try {
    const profil = await lireProfilUtilisateur(uid);
    role.value = profil?.role ?? null;
    nomUtilisateur.value = profil?.nom ?? '';
    nomInitial.value = nomUtilisateur.value;
  } catch (cause) {
    erreurProfil.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger le profil.';
  } finally {
    chargementProfil.value = false;
  }
});

async function enregistrerNom(): Promise<void> {
  const uid = utilisateurConnecte.value?.uid;
  if (!uid) {
    erreurNom.value = 'Connecte-toi pour modifier ton nom.';
    return;
  }

  enregistrementNom.value = true;
  messageNom.value = '';
  erreurNom.value = '';

  try {
    const nomNormalise = nomUtilisateur.value.trim();
    await enregistrerNomUtilisateur(uid, nomNormalise);
    nomUtilisateur.value = nomNormalise;
    nomInitial.value = nomNormalise;
    messageNom.value = 'Nom d’affichage enregistré.';
  } catch (cause) {
    erreurNom.value = cause instanceof Error
      ? cause.message
      : 'Impossible d’enregistrer le nom.';
  } finally {
    enregistrementNom.value = false;
  }
}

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

<style scoped>
.profil-form {
  display: grid;
  gap: 12px;
  margin: 20px 0;
}
</style>
