<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/gestion-catalogue" />
        </ion-buttons>
        <ion-title>Créer dans le catalogue</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>Ajouter une catégorie</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <ion-input
            v-model="nomCategorie"
            label="Nom de la catégorie"
            label-placement="stacked"
            :maxlength="60"
            required
          />
          <ion-button
            expand="block"
            :disabled="enregistrement || !nomCategorie.trim()"
            @click="creerCategorie"
          >
            Ajouter la catégorie
          </ion-button>
        </ion-card-content>
      </ion-card>

      <ion-card>
        <ion-card-header>
          <ion-card-title>Ajouter un livre</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <ion-input
            v-model="titre"
            label="Titre"
            label-placement="stacked"
            :maxlength="150"
            required
          />
          <ion-input
            v-model="auteur"
            label="Auteur"
            label-placement="stacked"
            :maxlength="120"
            required
          />
          <ion-textarea
            v-model="description"
            label="Description"
            label-placement="stacked"
            auto-grow
            required
          />

          <ion-select
            v-model="categorieId"
            label="Catégorie"
            label-placement="stacked"
            interface="popover"
          >
            <ion-select-option
              v-for="categorie in categories"
              :key="categorie.id"
              :value="categorie.id"
            >
              {{ categorie.data().nom }}
            </ion-select-option>
          </ion-select>

          <ion-input
            v-model="nombreExemplaires"
            label="Nombre d’exemplaires à créer (1–100)"
            label-placement="stacked"
            type="number"
            :min="1"
            :max="100"
          />

          <ion-button
            expand="block"
            :disabled="enregistrement || categories.length === 0"
            @click="creerLivre"
          >
            Ajouter le livre et ses exemplaires
          </ion-button>

          <ion-text v-if="categories.length === 0 && !chargement" color="medium">
            <p>Crée d’abord une catégorie pour pouvoir ajouter un livre.</p>
          </ion-text>
        </ion-card-content>
      </ion-card>

      <ion-text v-if="message" color="success"><p>{{ message }}</p></ion-text>
      <ion-text v-if="erreur" color="danger"><p>{{ erreur }}</p></ion-text>
      <ion-text v-if="erreurChargement" color="danger">
        <p>{{ erreurChargement }}</p>
      </ion-text>

      <div v-if="chargement">
        <ion-spinner name="crescent" />
        <ion-text color="medium">Chargement des catégories…</ion-text>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonBackButton,
  IonContent,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonInput,
  IonTextarea,
  IonSelect,
  IonSelectOption,
  IonButton,
  IonText,
  IonSpinner,
  onIonViewWillEnter,
} from '@ionic/vue';
import { chargerCategories } from '@/services/catalogue';
import {
  ajouterCategorie,
  ajouterLivreAvecExemplaires,
} from '@/services/gestionCatalogue';
import type { Categorie } from '@/models/firestore';
import type { QueryDocumentSnapshot } from 'firebase/firestore';

const categories = ref<QueryDocumentSnapshot<Categorie>[]>([]);
const nomCategorie = ref('');
const titre = ref('');
const auteur = ref('');
const description = ref('');
const categorieId = ref('');
const nombreExemplaires = ref('1');
const chargement = ref(true);
const enregistrement = ref(false);
const message = ref('');
const erreur = ref('');
const erreurChargement = ref('');

async function chargerCategoriesDisponibles(): Promise<void> {
  chargement.value = true;
  erreurChargement.value = '';

  try {
    categories.value = await chargerCategories();
  } catch (cause) {
    erreurChargement.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger les catégories.';
  } finally {
    chargement.value = false;
  }
}

async function creerCategorie(): Promise<void> {
  enregistrement.value = true;
  message.value = '';
  erreur.value = '';

  try {
    await ajouterCategorie(nomCategorie.value);
    nomCategorie.value = '';
    message.value = 'Catégorie ajoutée.';
    await chargerCategoriesDisponibles();
  } catch (cause) {
    erreur.value = cause instanceof Error
      ? cause.message
      : 'Impossible d’ajouter la catégorie.';
  } finally {
    enregistrement.value = false;
  }
}

async function creerLivre(): Promise<void> {
  enregistrement.value = true;
  message.value = '';
  erreur.value = '';

  try {
    await ajouterLivreAvecExemplaires({
      titre: titre.value,
      auteur: auteur.value,
      description: description.value,
      categorieId: categorieId.value,
    }, Number(nombreExemplaires.value));
    titre.value = '';
    auteur.value = '';
    description.value = '';
    categorieId.value = '';
    nombreExemplaires.value = '1';
    message.value = 'Livre et exemplaires ajoutés.';
  } catch (cause) {
    erreur.value = cause instanceof Error
      ? cause.message
      : 'Impossible d’ajouter le livre.';
  } finally {
    enregistrement.value = false;
  }
}

onIonViewWillEnter(chargerCategoriesDisponibles);
</script>
