<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />

      <ion-tab-bar slot="bottom">
        <template v-if="role === 'membre'">
          <ion-tab-button tab="catalogue" href="/tabs/catalogue">
            <ion-icon :icon="actif('catalogue') ? home : homeOutline" />
            <ion-label>Catalogue</ion-label>
          </ion-tab-button>

          <ion-tab-button tab="emprunts" href="/tabs/emprunts">
            <ion-icon :icon="actif('emprunts') ? book : bookOutline" />
            <ion-label>Mes emprunts</ion-label>
          </ion-tab-button>
        </template>

        <template v-else-if="role === 'bibliothecaire'">
          <ion-tab-button tab="gestion" href="/tabs/gestion">
            <ion-icon :icon="actif('gestion') ? book : bookOutline" />
            <ion-label>Demandes</ion-label>
          </ion-tab-button>

          <ion-tab-button tab="gestion-catalogue" href="/tabs/gestion-catalogue">
            <ion-icon :icon="actif('gestion-catalogue') ? home : homeOutline" />
            <ion-label>Catalogue</ion-label>
          </ion-tab-button>
        </template>

        <ion-tab-button tab="compte" href="/tabs/compte">
          <ion-icon :icon="actif('compte') ? person : personOutline" />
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
import { useRoute } from 'vue-router';
import { book, bookOutline, home, homeOutline, person, personOutline } from 'ionicons/icons';
import { utilisateurConnecte } from '@/services/auth';
import { lireRoleUtilisateur } from '@/services/profil';
import type { RoleUtilisateur } from '@/models/firestore';

const role = ref<RoleUtilisateur | null>(null);
const erreurRole = ref<string | null>(null);
const route = useRoute();

function actif(onglet: string): boolean {
  if (onglet === 'catalogue' && route.path.startsWith('/tabs/livres/')) return true;
  const base = `/tabs/${onglet}`;
  return route.path === base || route.path.startsWith(`${base}/`);
}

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

<style scoped>
ion-tab-bar {
  --background: #ffffff;
  --border: none;
  height: 74px;
  padding: 6px 8px calc(env(safe-area-inset-bottom, 0px) + 4px);
  border-radius: 30px 30px 0 0;
  box-shadow: 0 -8px 24px rgba(74, 58, 168, 0.16);
}

ion-tab-button {
  --color: #3f3b63;
  --color-selected: #4a3aa8;
  --background: transparent;
  gap: 2px;
  font-size: 0.74rem;
}

ion-tab-button ion-icon {
  font-size: 26px;
}

ion-tab-button.tab-selected ion-label {
  font-weight: 700;
}
</style>
