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
            fill="outline"
            label-placement="stacked"
            :maxlength="60"
            required
          >
            <span slot="label" class="form-field-label">Nom de la catégorie</span>
          </ion-input>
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
            fill="outline"
            label-placement="stacked"
            :maxlength="150"
            required
          >
            <span slot="label" class="form-field-label">Titre</span>
          </ion-input>
          <ion-input
            v-model="auteur"
            fill="outline"
            label-placement="stacked"
            :maxlength="120"
            required
          >
            <span slot="label" class="form-field-label">Auteur</span>
          </ion-input>
          <ion-textarea
            v-model="description"
            fill="outline"
            label-placement="stacked"
            auto-grow
            required
          >
            <span slot="label" class="form-field-label">Description</span>
          </ion-textarea>

          <div class="couverture">
            <ion-text color="medium">
              <p>Couverture (JPG/JPEG, PNG ou WebP, 500 Ko maximum)</p>
            </ion-text>
            <input
              ref="champCouverture"
              class="champ-fichier"
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              aria-label="Choisir une image de couverture"
              @change="choisirCouverture"
            />
            <ion-button
              fill="outline"
              :disabled="enregistrement"
              @click="champCouverture?.click()"
            >
              Choisir une image
            </ion-button>
            <ion-button
              v-if="couvertureBase64"
              fill="clear"
              color="medium"
              :disabled="enregistrement"
              @click="retirerCouverture"
            >
              Retirer l’image
            </ion-button>
            <img
              v-if="couvertureBase64"
              class="apercu-couverture"
              :src="couvertureBase64"
              alt="Aperçu de la couverture du livre"
            />
            <ion-text v-if="nomFichierCouverture" color="medium">
              <p>{{ nomFichierCouverture }}</p>
            </ion-text>
          </div>

          <ion-select
            v-model="categorieId"
            fill="outline"
            label-placement="stacked"
            interface="popover"
          >
            <span slot="label" class="form-field-label">Catégorie</span>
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
            fill="outline"
            label-placement="stacked"
            type="number"
            :min="1"
            :max="100"
          >
            <span slot="label" class="form-field-label">Nombre d’exemplaires à créer (1–100)</span>
          </ion-input>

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
const champCouverture = ref<HTMLInputElement | null>(null);
const couvertureBase64 = ref('');
const nomFichierCouverture = ref('');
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

async function choisirCouverture(event: Event): Promise<void> {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;

  const fichier = input.files?.[0];
  input.value = '';
  if (!fichier) return;

  const typesAcceptes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!typesAcceptes.includes(fichier.type)) {
    erreur.value = 'Choisis une image JPG/JPEG, PNG ou WebP.';
    return;
  }
  if (fichier.size > 500 * 1024) {
    erreur.value = 'La couverture ne doit pas dépasser 500 Ko.';
    return;
  }

  erreur.value = '';
  try {
    const lecteur = new FileReader();
    couvertureBase64.value = await new Promise<string>((resolve, reject) => {
      lecteur.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
      lecteur.onload = () => {
        if (typeof lecteur.result !== 'string') {
          reject(new Error('Le fichier image n’a pas pu être converti.'));
          return;
        }
        resolve(lecteur.result);
      };
      lecteur.readAsDataURL(fichier);
    });
    nomFichierCouverture.value = fichier.name;
  } catch (cause) {
    erreur.value = cause instanceof Error
      ? cause.message
      : 'Impossible de lire le fichier image.';
  }
}

function retirerCouverture(): void {
  couvertureBase64.value = '';
  nomFichierCouverture.value = '';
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
      ...(couvertureBase64.value ? { couvertureBase64: couvertureBase64.value } : {}),
    }, Number(nombreExemplaires.value));
    titre.value = '';
    auteur.value = '';
    description.value = '';
    categorieId.value = '';
    nombreExemplaires.value = '1';
    retirerCouverture();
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

<style scoped>
.couverture {
  margin: 1rem 0;
}

.champ-fichier {
  display: none;
}

.apercu-couverture {
  display: block;
  max-width: 160px;
  max-height: 220px;
  margin-top: 0.75rem;
  object-fit: contain;
}
</style>
