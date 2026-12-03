<template>
  <ion-page>
    <ion-content class="bib-auth" :fullscreen="true">
      <div class="auth">
        <div class="auth-logo" role="img" aria-label="Bibliothèque" />
        <h1 class="auth-marque">Bibliothèque</h1>
        <p class="auth-slogan">Lire • Découvrir • Apprendre</p>

        <h2 class="auth-titre">{{ mode === 'connexion' ? 'Bienvenue !' : 'Créer un compte' }}</h2>
        <p class="auth-sous-titre">
          {{ mode === 'connexion'
            ? 'Connectez-vous pour accéder à votre espace'
            : 'Inscrivez-vous pour accéder à votre espace' }}
        </p>

        <form class="auth-form" @submit.prevent="soumettre">
          <div v-if="mode === 'inscription'" class="champ-auth">
            <ion-icon :icon="personOutline" />
            <input
              v-model="nomUtilisateur"
              class="saisie"
              type="text"
              placeholder="Nom d’affichage"
              aria-label="Nom d’affichage"
              autocomplete="name"
              :maxlength="60"
              required
            />
          </div>
          <div class="champ-auth">
            <ion-icon :icon="mail" />
            <input
              v-model="email"
              class="saisie"
              type="email"
              placeholder="Adresse e-mail"
              aria-label="Adresse e-mail"
              autocomplete="email"
              required
            />
          </div>
          <div class="champ-auth">
            <ion-icon :icon="lockClosed" />
            <input
              v-model="motDePasse"
              class="saisie"
              :type="voirMotDePasse ? 'text' : 'password'"
              placeholder="Mot de passe"
              aria-label="Mot de passe"
              :autocomplete="mode === 'inscription' ? 'new-password' : 'current-password'"
              required
            />
            <button
              type="button"
              class="champ-oeil"
              :aria-label="voirMotDePasse ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
              @click="voirMotDePasse = !voirMotDePasse"
            >
              <ion-icon :icon="voirMotDePasse ? eyeOutline : eyeOffOutline" />
            </button>
          </div>
          <div v-if="mode === 'inscription'" class="champ-auth">
            <ion-icon :icon="lockClosed" />
            <input
              v-model="confirmation"
              class="saisie"
              :type="voirMotDePasse ? 'text' : 'password'"
              placeholder="Confirmer le mot de passe"
              aria-label="Confirmer le mot de passe"
              autocomplete="new-password"
              required
            />
          </div>

          <p v-if="erreur" class="note note--erreur">{{ erreur }}</p>

          <button class="btn btn--primaire btn--bloc" type="submit" :disabled="chargement">
            {{ chargement ? 'Veuillez patienter…' : mode === 'connexion' ? 'Se connecter' : 'Créer mon compte' }}
          </button>
        </form>

        <button
          type="button"
          class="btn btn--contour btn--bloc"
          :disabled="chargement"
          @click="connexionGoogle"
        >
          <svg class="logo-google" viewBox="0 0 48 48" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
          </svg>
          Se connecter avec Google
        </button>

        <button type="button" class="btn btn--contour btn--bloc" @click="basculerMode">
          <ion-icon :icon="mode === 'connexion' ? personAddOutline : logInOutline" />
          {{ mode === 'connexion' ? 'S’inscrire' : 'Se connecter' }}
        </button>

        <p v-if="mode === 'connexion'" class="note note--info">
          Compte bibliothécaire :
          <strong>admin@gmail.com/12345678</strong>.
        </p>

        <div class="deco deco--livres" />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { FirebaseError } from 'firebase/app';
import { IonPage, IonContent, IonIcon } from '@ionic/vue';
import {
  mail,
  lockClosed,
  personOutline,
  personAddOutline,
  logInOutline,
  eyeOutline,
  eyeOffOutline,
} from 'ionicons/icons';
import { useRouter } from 'vue-router';
import {
  connecter,
  connecterAvecGoogle,
  erreurInitialisationAuth,
  inscrire,
} from '@/services/auth';

const router = useRouter();
const mode = ref<'connexion' | 'inscription'>('connexion');
const nomUtilisateur = ref('');
const email = ref('');
const motDePasse = ref('');
const confirmation = ref('');
const voirMotDePasse = ref(false);
const chargement = ref(false);
const erreur = ref<string | null>(
  erreurInitialisationAuth.value
    ? "Impossible de vérifier l'état de la connexion. Vérifie ta connexion Internet puis réessaie."
    : null,
);

watch(mode, () => {
  erreur.value = null;
});

function basculerMode(): void {
  mode.value = mode.value === 'connexion' ? 'inscription' : 'connexion';
}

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
    case 'auth/popup-closed-by-user':
      return 'La fenêtre de connexion Google a été fermée avant la fin.';
    case 'auth/popup-blocked':
      return 'La fenêtre contextuelle a été bloquée par le navigateur. Autorise les popups puis réessaie.';
    case 'auth/cancelled-popup-request':
      return 'Une autre demande de connexion est déjà en cours.';
    case 'auth/account-exists-with-different-credential':
      return 'Un compte existe déjà avec cette adresse e-mail et un autre mode de connexion.';
    default:
      return "Firebase n'a pas pu terminer l'authentification.";
  }
}

async function connexionGoogle(): Promise<void> {
  erreur.value = null;
  chargement.value = true;

  try {
    await connecterAvecGoogle();
    await router.replace('/tabs/catalogue');
  } catch (e: unknown) {
    erreur.value = messageErreurAuth(e);
  } finally {
    chargement.value = false;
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
.logo-google {
  flex: none;
  width: 1.2rem;
  height: 1.2rem;
}
</style>
