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
  IonCardTitle, IonCardContent, IonButton, IonText,
} from '@ionic/vue';
import { useRouter } from 'vue-router';
import { deconnecter, utilisateurConnecte } from '@/services/auth';
import { lireRoleUtilisateur } from '@/services/profil';
import type { RoleUtilisateur } from '@/models/firestore';

const router = useRouter();
const chargement = ref(false);
const erreur = ref<string | null>(null);
const role = ref<RoleUtilisateur | null>(null);
const erreurProfil = ref<string | null>(null);

onMounted(async () => {
  const uid = utilisateurConnecte.value?.uid;
  if (!uid) return;

  try {
    role.value = await lireRoleUtilisateur(uid);
  } catch (cause) {
    erreurProfil.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger le profil.';
  }
});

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
