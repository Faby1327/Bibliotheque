<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />

      <ion-tab-bar slot="bottom">
        <template v-if="role === 'membre'">
          <ion-tab-button tab="catalogue" href="/tabs/catalogue">
            <ion-icon :icon="libraryOutline" />
            <ion-label>Catalogue</ion-label>
          </ion-tab-button>

          <ion-tab-button tab="emprunts" href="/tabs/emprunts">
            <ion-icon :icon="bookOutline" />
            <ion-label>Mes emprunts</ion-label>
          </ion-tab-button>
        </template>

        <template v-else-if="role === 'bibliothecaire'">
          <ion-tab-button tab="gestion" href="/tabs/gestion">
            <ion-icon :icon="bookOutline" />
            <ion-label>Demandes</ion-label>
          </ion-tab-button>

          <ion-tab-button tab="gestion-catalogue" href="/tabs/gestion-catalogue">
            <ion-icon :icon="libraryOutline" />
            <ion-label>Catalogue</ion-label>
          </ion-tab-button>
        </template>

        <ion-tab-button tab="compte" href="/tabs/compte">
          <ion-icon :icon="personCircleOutline" />
          <ion-label>Compte</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
    <ion-toast
      :is-open="erreurRole !== null"
      :message="erreurRole ?? ''"
      :duration="5000"
      @didDismiss="erreurRole = null"
    />
  </ion-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  IonPage,
  IonTabs,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel,
  IonToast,
} from '@ionic/vue';
import { libraryOutline, bookOutline, personCircleOutline } from 'ionicons/icons';
import { utilisateurConnecte } from '@/services/auth';
import { lireRoleUtilisateur } from '@/services/profil';
import type { RoleUtilisateur } from '@/models/firestore';

const role = ref<RoleUtilisateur | null>(null);
const erreurRole = ref<string | null>(null);

onMounted(async () => {
  const uid = utilisateurConnecte.value?.uid;
  if (!uid) return;

  try {
    role.value = await lireRoleUtilisateur(uid);
    if (!role.value) throw new Error('Le rôle du compte est introuvable.');
  } catch (cause) {
    erreurRole.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger le rôle du compte.';
  }
});
</script>
