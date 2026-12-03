<template>
  <ion-page>
    <ion-content class="bib-content" :fullscreen="true">
      <div class="page">
        <div class="hero hero--onde">
          <div class="profil">
            <div class="profil-avatar">
              <ion-icon :icon="person" />
              <span class="profil-crayon"><ion-icon :icon="pencil" /></span>
            </div>
            <h1 class="profil-nom">{{ nomAffiche }}</h1>
            <p v-if="role" class="profil-role">{{ role === 'bibliothecaire' ? 'Bibliothécaire' : 'Lecteur' }}</p>
            <p class="profil-email"><ion-icon :icon="mail" />{{ utilisateurConnecte?.email }}</p>
          </div>
        </div>

        <div class="page-corps">
          <div class="menu">
            <button type="button" class="menu-ligne" @click="infosOuvertes = !infosOuvertes">
              <ion-icon :icon="person" />
              <span>Mes informations</span>
            </button>
            <div v-if="infosOuvertes" class="menu-panneau">
              <p v-if="role !== 'membre'">{{ utilisateurConnecte?.email }}</p>
              <form v-if="role === 'membre'" class="formulaire" @submit.prevent="enregistrerNom">
                <label class="etiquette">
                  Nom d’affichage
                  <input
                    v-model="nomUtilisateur"
                    class="saisie"
                    type="text"
                    autocomplete="name"
                    :maxlength="60"
                    required
                  />
                </label>
                <p v-if="messageNom" class="note note--ok">{{ messageNom }}</p>
                <p v-if="erreurNom" class="note note--erreur">{{ erreurNom }}</p>
                <button
                  type="submit"
                  class="btn btn--primaire btn--bloc"
                  :disabled="chargementProfil || enregistrementNom || !nomUtilisateur.trim() || nomUtilisateur.trim() === nomInitial"
                >
                  {{ enregistrementNom ? 'Enregistrement…' : 'Enregistrer le nom' }}
                </button>
              </form>
            </div>
            <button type="button" class="menu-ligne" @click="ouvrirEmprunts">
              <ion-icon :icon="book" />
              <span>Mes emprunts</span>
            </button>
            
          </div>

          <div class="menu">
            <button type="button" class="menu-ligne" @click="bientot">
              <ion-icon :icon="settings" />
              <span>Paramètres</span>
            </button>
            <button type="button" class="menu-ligne" @click="bientot">
              <ion-icon :icon="helpCircle" />
              <span>Aide &amp; Support</span>
            </button>
          </div>

          <p v-if="erreurProfil" class="note note--erreur">{{ erreurProfil }}</p>
          <p v-if="messageInfo" class="note note--info">{{ messageInfo }}</p>
          <p v-if="erreur" class="note note--erreur">{{ erreur }}</p>

          <button type="button" class="btn btn--danger btn--bloc" :disabled="chargement" @click="quitter">
            <ion-icon :icon="logOutOutline" />
            {{ chargement ? 'Veuillez patienter…' : 'Se déconnecter' }}
          </button>
        </div>

        <div class="deco deco--livres" />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { IonPage, IonContent, IonIcon } from '@ionic/vue';
import {
  person, pencil, mail, book, paperPlane, time, settings, helpCircle, logOutOutline,
} from 'ionicons/icons';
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
const infosOuvertes = ref(false);
const messageInfo = ref('');

/** Nom affiché dans le bandeau : nom d'affichage, sinon début de l'adresse e-mail. */
const nomAffiche = computed(
  () => nomInitial.value || utilisateurConnecte.value?.email?.split('@')[0] || 'Mon compte',
);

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

function ouvrirEmprunts(): void {
  void router.push(role.value === 'bibliothecaire' ? '/tabs/gestion' : '/tabs/emprunts');
}

function bientot(): void {
  messageInfo.value = 'Cette section sera bientôt disponible.';
  window.setTimeout(() => {
    messageInfo.value = '';
  }, 3000);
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
