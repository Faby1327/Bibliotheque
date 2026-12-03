<template>
  <ion-page>
    <ion-header class="bib-head">
      <div class="hero">
        <div class="hero-barre">
          <ion-buttons>
            <ion-back-button default-href="/tabs/gestion-catalogue" text="" />
          </ion-buttons>
          <h1 class="hero-titre">Créer dans le catalogue</h1>
        </div>
      </div>
    </ion-header>

    <ion-content class="bib-content">
      <div class="page-corps">
        <section class="carte-formulaire">
          <h2><ion-icon :icon="folderOpenOutline" />Ajouter une catégorie</h2>
          <div class="formulaire">
            <label class="etiquette">
              Nom de la catégorie
              <input v-model="nomCategorie" class="saisie" type="text" :maxlength="60" required />
            </label>
            <button
              type="button"
              class="btn btn--primaire btn--bloc"
              :disabled="enregistrement || !nomCategorie.trim()"
              @click="creerCategorie"
            >
              <ion-icon :icon="addCircleOutline" />
              Ajouter la catégorie
            </button>
          </div>
        </section>

        <section class="carte-formulaire">
          <h2><ion-icon :icon="bookOutline" />Ajouter un livre</h2>
          <div class="formulaire">
            <label class="etiquette">
              Titre
              <input v-model="titre" class="saisie" type="text" :maxlength="150" required />
            </label>
            <label class="etiquette">
              Auteur
              <input v-model="auteur" class="saisie" type="text" :maxlength="120" required />
            </label>
            <label class="etiquette">
              Description
              <textarea v-model="description" class="saisie" rows="3" required />
            </label>
            <label class="etiquette">
              Catégorie
              <select v-model="categorieId" class="saisie">
                <option value="" disabled>Choisir une catégorie</option>
                <option v-for="categorie in categories" :key="categorie.id" :value="categorie.id">
                  {{ categorie.data().nom }}
                </option>
              </select>
            </label>
            <label class="etiquette">
              Nombre d’exemplaires à créer (1–100)
              <input v-model="nombreExemplaires" class="saisie" type="number" :min="1" :max="100" />
            </label>

            <button
              type="button"
              class="btn btn--primaire btn--bloc"
              :disabled="enregistrement || categories.length === 0"
              @click="creerLivre"
            >
              <ion-icon :icon="addCircleOutline" />
              Ajouter le livre et ses exemplaires
            </button>

            <p v-if="categories.length === 0 && !chargement" class="note note--info">
              Crée d’abord une catégorie pour pouvoir ajouter un livre.
            </p>
          </div>
        </section>

        <p v-if="message" class="note note--ok">{{ message }}</p>
        <p v-if="erreur" class="note note--erreur">{{ erreur }}</p>
        <p v-if="erreurChargement" class="note note--erreur">{{ erreurChargement }}</p>

        <div v-if="chargement" class="etat">
          <ion-spinner name="crescent" />
          <span>Chargement des catégories…</span>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import {
  IonPage,
  IonHeader,
  IonButtons,
  IonBackButton,
  IonContent,
  IonIcon,
  IonSpinner,
  onIonViewWillEnter,
} from '@ionic/vue';
import { addCircleOutline, bookOutline, folderOpenOutline } from 'ionicons/icons';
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
