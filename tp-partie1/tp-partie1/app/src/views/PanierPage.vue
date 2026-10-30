<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Panier</ion-title>
        <ion-buttons v-if="lignes.length > 0" slot="end">
          <ion-button @click="vider">Vider</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div v-if="lignes.length === 0" class="ion-text-center">
        <ion-text color="medium">
          <p>Votre panier est vide.</p>
        </ion-text>
        <ion-button expand="block" router-link="/tabs/menu">
          Voir le menu
        </ion-button>
      </div>

      <template v-else>
        <ion-list>
          <ion-item v-for="ligne in lignes" :key="ligne.plat.id">
            <ion-label>
              <h2>{{ ligne.plat.nom }}</h2>
              <p>{{ formatAriary(ligne.plat.prix) }} × {{ ligne.quantite }}</p>
            </ion-label>

            <ion-button
              slot="end"
              fill="clear"
              aria-label="Diminuer la quantité"
              @click="changerQuantite(ligne.plat.id, -1)"
            >
              <ion-icon slot="icon-only" :icon="removeCircleOutline" />
            </ion-button>
            <ion-button
              slot="end"
              fill="clear"
              aria-label="Augmenter la quantité"
              @click="changerQuantite(ligne.plat.id, 1)"
            >
              <ion-icon slot="icon-only" :icon="addCircleOutline" />
            </ion-button>
          </ion-item>
        </ion-list>

        <ion-input
          v-model="table"
          type="number"
          label="Numéro de table"
          label-placement="floating"
          fill="outline"
          :class="{ 'ion-invalid ion-touched': erreurTable }"
          :error-text="erreurTable"
        />
        <ion-button
          expand="block"
          class="ion-margin-top"
          :disabled="envoi"
          @click="confirmer"
        >
          Envoyer la commande
        </ion-button>

        <ion-item lines="full">
          <ion-label><strong>Total</strong></ion-label>
          <ion-note slot="end">{{ formatAriary(total) }}</ion-note>
        </ion-item>
      </template>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { ref } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton,
  IonContent, IonText, IonList, IonItem, IonLabel, IonIcon, IonNote, IonInput,
  alertController,
} from '@ionic/vue';
import { addCircleOutline, removeCircleOutline } from 'ionicons/icons';
import { usePanier } from '@/composables/usePanier';
import { formatAriary } from '@/utils/format';

const { lignes, changerQuantite, vider, total } = usePanier();
const table = ref('');
const erreurTable = ref(null);
const envoi = ref(false);

async function confirmer() {
  const alerte = await alertController.create({
    header: 'Confirmer la commande',
    message: `Table ${table.value} : ${formatAriary(total.value)}`,
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Envoyer', role: 'confirm' },
    ],
  });

  await alerte.present();
  const { role } = await alerte.onDidDismiss();

  if (role === 'confirm') await envoyer();
}

async function envoyer() {
  // L'envoi réel sera ajouté à l'étape 4.
}
</script>
