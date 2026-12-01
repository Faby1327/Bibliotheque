<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />

      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="catalogue" href="/tabs/catalogue">
          <ion-icon :icon="libraryOutline" />
          <ion-label>Catalogue</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="emprunts" href="/tabs/emprunts">
          <ion-icon :icon="bookOutline" />
          <ion-label>Mes emprunts</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="compte" href="/tabs/compte">
          <ion-icon :icon="personCircleOutline" />
          <ion-label>Compte</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonTabs, IonRouterOutlet, IonTabBar, IonTabButton, IonIcon, IonLabel } from '@ionic/vue';
import { libraryOutline, bookOutline, personCircleOutline } from 'ionicons/icons';
</script>
