<template>
  <!-- ion-page : l'enveloppe obligatoire de chaque page -->
  <ion-page>
    <!-- En-tête fixe en haut de l'écran -->
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Menu du jour</ion-title>
      </ion-toolbar>
      <ion-toolbar>
        <ion-searchbar v-model="recherche" placeholder="Rechercher un plat" :debounce="250" />
      </ion-toolbar>
    </ion-header>

    <!-- Zone qui défile -->
    <ion-content>
      <ion-refresher slot="fixed" @ion-refresh="rafraichir">
        <ion-refresher-content />
      </ion-refresher>

      <!-- 1. Chargement en cours -->
      <div v-if="chargement" class="ion-text-center ion-padding">
        <ion-spinner />
      </div>

      <!-- 2. Erreur -->
      <div v-else-if="erreur" class="ion-padding">
        <ion-text color="danger">
          <p>{{ erreur }}</p>
        </ion-text>
        <ion-button expand="block" @click="charger">Réessayer</ion-button>
      </div>

      <!-- 3. La liste des plats -->
      <ion-list v-else-if="platsFiltres.length > 0">
        <ion-item
          v-for="plat in platsFiltres"
          :key="plat.id"
          :router-link="`/tabs/menu/${plat.id}`"
        >
          <ion-label>
            <h2>{{ plat.nom }}</h2>
            <p>{{ plat.description }}</p>
            <ion-text color="primary">
              <strong>{{ formatAriary(plat.prix) }}</strong>
            </ion-text>
            <ion-badge v-if="!plat.disponible" color="medium">Épuisé</ion-badge>
          </ion-label>
          <ion-button
            slot="end"
            fill="clear"
            :disabled="!plat.disponible"
            @click.stop.prevent="ajouterAuPanier(plat)"
          >
            <ion-icon slot="icon-only" :icon="addCircleOutline" />
          </ion-button>
        </ion-item>
      </ion-list>
      <p v-else class="ion-text-center ion-padding">Aucun plat ne correspond.</p>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent,
  IonList, IonItem, IonLabel, IonSpinner, IonText, IonButton, IonBadge, IonSearchbar,
  IonIcon, IonRefresher, IonRefresherContent, toastController,
  onIonViewWillEnter, onIonViewDidLeave,
} from '@ionic/vue';
import { addCircleOutline } from 'ionicons/icons';
import api from '@/services/api';
import { formatAriary } from '@/utils/format';
import { usePanier } from '@/composables/usePanier';

const plats = ref([]);
const recherche = ref('');
const chargement = ref(true);
const erreur = ref(null);
const { ajouter } = usePanier();

const platsFiltres = computed(() => {
  const texte = recherche.value.trim().toLowerCase();
  return plats.value.filter((plat) => plat.nom.toLowerCase().includes(texte));
});

async function ajouterAuPanier(plat) {
  ajouter(plat);

  const toast = await toastController.create({
    message: `${plat.nom} ajouté au panier`,
    duration: 1500,
    position: 'top',
    color: 'secondary',
  });
  await toast.present();
}

async function charger() {
  chargement.value = true;
  erreur.value = null;
  try {
    plats.value = await api.getPlats();
  } catch (e) {
    erreur.value = "Impossible de joindre l'API. Est-elle lancée ?";
    console.error(e);
  } finally {
    chargement.value = false;
  }
}

async function rafraichir(event) {
  await charger();
  event.target.complete();
}

onMounted(charger);
onMounted(() => console.log('MENU onMounted'));
onUnmounted(() => console.log('MENU onUnmounted'));
onIonViewWillEnter(() => console.log('MENU ionViewWillEnter'));
onIonViewDidLeave(() => console.log('MENU ionViewDidLeave'));
</script>
