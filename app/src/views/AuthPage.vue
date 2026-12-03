<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Bibliothèque — compte</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-card class="auth-card">
        <ion-card-header>
          <ion-card-title>
            {{ mode === 'connexion' ? 'Se connecter' : 'Créer un compte' }}
          </ion-card-title>
        </ion-card-header>

        <ion-card-content>
          <ion-segment v-model="mode">
            <ion-segment-button value="connexion">
              <ion-label>Connexion</ion-label>
            </ion-segment-button>
            <ion-segment-button value="inscription">
              <ion-label>Inscription</ion-label>
            </ion-segment-button>
          </ion-segment>

          <form class="auth-form" @submit.prevent="soumettre">
            <ion-input
              v-if="mode === 'inscription'"
              v-model="nomUtilisateur"
              type="text"
              fill="outline"
              label-placement="stacked"
              autocomplete="name"
              :maxlength="60"
              required
            >
              <span slot="label" class="form-field-label">Nom d’affichage</span>
            </ion-input>
            <ion-input
              v-model="email"
              type="email"
              fill="outline"
              label-placement="stacked"
              autocomplete="email"
              required
            >
              <span slot="label" class="form-field-label">Adresse e-mail</span>
            </ion-input>
            <ion-input
              v-model="motDePasse"
              type="password"
              fill="outline"
              label-placement="stacked"
              :autocomplete="mode === 'inscription' ? 'new-password' : 'current-password'"
              required
            >
              <span slot="label" class="form-field-label">Mot de passe</span>
            </ion-input>
            <ion-input
              v-if="mode === 'inscription'"
              v-model="confirmation"
              type="password"
              fill="outline"
              label-placement="stacked"
              autocomplete="new-password"
              required
            >
              <span slot="label" class="form-field-label">Confirmer le mot de passe</span>
            </ion-input>

            <ion-text v-if="erreur" color="danger">
              <p>{{ erreur }}</p>
            </ion-text>

            <ion-button expand="block" type="submit" :disabled="chargement">
              {{ chargement ? 'Veuillez patienter…' : mode === 'connexion' ? 'Se connecter' : 'Créer mon compte' }}
            </ion-button>
          </form>
                  <p v-if="mode === 'connexion'" class="note note--info">
          Compte bibliothécaire :
          <strong>admin@gmail.com/12345678</strong>.
        </p>
        </ion-card-content>
      </ion-card>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { FirebaseError } from 'firebase/app';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader,
  IonCardTitle, IonCardContent, IonSegment, IonSegmentButton, IonLabel, IonInput,
  IonButton, IonText,
} from '@ionic/vue';
import { useRouter } from 'vue-router';
import { connecter, erreurInitialisationAuth, inscrire } from '@/services/auth';

const router = useRouter();
const mode = ref<'connexion' | 'inscription'>('connexion');
const nomUtilisateur = ref('');
const email = ref('');
const motDePasse = ref('');
const confirmation = ref('');
const chargement = ref(false);
const erreur = ref<string | null>(
  erreurInitialisationAuth.value
    ? "Impossible de vérifier l'état de la connexion. Vérifie ta connexion Internet puis réessaie."
    : null,
);

watch(mode, () => {
  erreur.value = null;
});

function messageErreurAuth(e: unknown): string {
  if (!(e instanceof FirebaseError)) {
    return e instanceof Error
      ? e.message
      : "Une erreur inattendue est survenue pendant l'authentification.";
  }

  switch (e.code) {
    case 'permission-denied':
      return "Le compte est connecté, mais Firestore a refusé l'accès au profil. Vérifie les règles Firestore puis reconnecte-toi.";
    case 'unavailable':
      return "Le compte est connecté, mais Firestore est momentanément indisponible. Réessaie.";
    case 'auth/email-already-in-use':
      return 'Cette adresse e-mail possède déjà un compte.';
    case 'auth/invalid-email':
      return "L'adresse e-mail n'est pas valide.";
    case 'auth/invalid-credential':
      return "L'adresse e-mail ou le mot de passe est incorrect.";
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    case 'auth/operation-not-allowed':
      return "La connexion par e-mail n'est pas activée dans Firebase.";
    case 'auth/network-request-failed':
      return "Impossible de contacter Firebase. Vérifie ta connexion Internet.";
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Réessaie un peu plus tard.';
    default:
      return "Firebase n'a pas pu terminer l'authentification.";
  }
}

async function soumettre(): Promise<void> {
  erreur.value = null;

  if (!email.value.trim() || !motDePasse.value) {
    erreur.value = 'Saisis ton adresse e-mail et ton mot de passe.';
    return;
  }

  if (mode.value === 'inscription') {
    if (!nomUtilisateur.value.trim()) {
      erreur.value = 'Saisis ton nom d’affichage.';
      return;
    }

    if (motDePasse.value.length < 6) {
      erreur.value = 'Le mot de passe doit contenir au moins 6 caractères.';
      return;
    }

    if (motDePasse.value !== confirmation.value) {
      erreur.value = 'Les deux mots de passe ne correspondent pas.';
      return;
    }
  }

  chargement.value = true;

  try {
    if (mode.value === 'inscription') {
      await inscrire(email.value.trim(), motDePasse.value, nomUtilisateur.value);
    } else {
      await connecter(email.value.trim(), motDePasse.value);
    }

    await router.replace('/tabs/catalogue');
  } catch (e: unknown) {
    erreur.value = messageErreurAuth(e);
  } finally {
    chargement.value = false;
  }
}
</script>

<style scoped>
.auth-card {
  max-width: 480px;
  margin: 24px auto;
}

.auth-form {
  display: grid;
  gap: 18px;
  margin-top: 20px;
}
</style>
