<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/menu" text="Menu" />
        </ion-buttons>
        <ion-title>{{ plat ? plat.nom : 'Plat' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div v-if="!plat && !erreur" class="ion-text-center"><ion-spinner /></div>
      <ion-text v-if="erreur" color="danger"><p>{{ erreur }}</p></ion-text>

      <ion-card v-if="plat">
        <img v-if="photo" :src="photo" alt="Photo du plat" class="photo-plat" />
        <ion-card-header>
          <ion-card-subtitle>{{ plat.categorie?.nom ?? 'Catégorie inconnue' }}</ion-card-subtitle>
          <ion-card-title>{{ plat.nom }}</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <p>{{ plat.description }}</p>
          <ion-button expand="block" fill="outline" @click="prendrePhoto">
            <ion-icon slot="start" :icon="cameraOutline" />
            Photographier mon plat
          </ion-button>
          <ion-text v-if="erreurPhoto" color="danger"><p>{{ erreurPhoto }}</p></ion-text>
          <h2 class="prix">{{ formatAriary(Number(plat.prix)) }}</h2>
          <ion-badge v-if="!plat.disponible" color="medium">Épuisé</ion-badge>
          <ion-button
            expand="block"
            fill="outline"
            color="danger"
            :disabled="chargementFavoris || sauvegardeFavoris"
            :aria-label="estFavori(plat.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'"
            @click="basculer(plat.id)"
          >
            <ion-icon
              slot="start"
              :icon="estFavori(plat.id) ? heart : heartOutline"
            />
            {{ estFavori(plat.id) ? 'Retirer des favoris' : 'Ajouter aux favoris' }}
          </ion-button>
          <ion-text v-if="erreurFavoris" color="danger"><p>{{ erreurFavoris }}</p></ion-text>
        </ion-card-content>
      </ion-card>

      <ion-button v-if="plat" expand="block" :disabled="!plat.disponible" @click="ajouterEtRevenir">
        <ion-icon slot="start" :icon="cartOutline" />
        Ajouter au panier
      </ion-button>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton,
  IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonBadge,
  IonButton, IonIcon, IonSpinner, IonText, useIonRouter,
} from '@ionic/vue';
import { Camera, CameraErrorCode } from '@capacitor/camera';
import { cameraOutline, cartOutline, heart, heartOutline } from 'ionicons/icons';
import api, { ErreurApi } from '@/services/api';
import { formatAriary } from '@/utils/format';
import { usePanier } from '@/composables/usePanier';
import { useFavoris } from '@/composables/useFavoris';
import type { Plat } from '@/types/gargote';

const route = useRoute();
const ionRouter = useIonRouter();
const { ajouter } = usePanier();
const {
  estFavori,
  basculer,
  chargementFavoris,
  sauvegardeFavoris,
  erreurFavoris,
} = useFavoris();

const plat = ref<Plat | null>(null);
const erreur = ref<string | null>(null);
const photo = ref<string | undefined>(undefined);
const erreurPhoto = ref<string | null>(null);

onMounted(async () => {
  try {
    plat.value = await api.getPlat(Number(route.params.id));
  } catch (e) {
    erreur.value = e instanceof ErreurApi && e.statut === 404
      ? "Ce plat n'existe pas."
      : "Impossible de charger le plat.";
  }
});

async function prendrePhoto(): Promise<void> {
  erreurPhoto.value = null;

  try {
    const resultat = await Camera.takePhoto({
      quality: 60,
      targetWidth: 800,
      targetHeight: 800,
    });

    if (!resultat.webPath) {
      erreurPhoto.value = "La caméra n'a pas fourni de chemin pour afficher la photo.";
      return;
    }

    photo.value = resultat.webPath;
  } catch (e: unknown) {
    if (
      typeof e === 'object'
      && e !== null
      && 'code' in e
      && e.code === CameraErrorCode.TakePhotoCancelled
    ) {
      return;
    }

    erreurPhoto.value = "Impossible de prendre la photo. Vérifie l'autorisation de la caméra puis réessaie.";
  }
}

function ajouterEtRevenir(): void {
  if (!plat.value) return;
  ajouter(plat.value);
  ionRouter.back(); // retour au menu, avec l'animation de retour
}
</script>

<style scoped>
.photo-plat {
  display: block;
  width: 100%;
  max-height: 320px;
  object-fit: cover;
}

.prix {
  margin-top: 12px;
  font-weight: 700;
  color: var(--ion-color-primary);
}
</style>
