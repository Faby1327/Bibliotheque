<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Gestion de la bibliothèque</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>Emprunts en cours</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <ion-button
            fill="outline"
            :disabled="chargementEmpruntsEnCours"
            @click="chargerListeEmpruntsEnCours"
          >
            Actualiser les emprunts
          </ion-button>

          <div v-if="chargementEmpruntsEnCours" class="etat">
            <ion-spinner name="crescent" />
            <ion-text color="medium">Chargement des emprunts…</ion-text>
          </div>
          <ion-text v-else-if="erreurEmpruntsEnCours" color="danger">
            <p>{{ erreurEmpruntsEnCours }}</p>
          </ion-text>
          <ion-text v-else-if="empruntsEnCours.length === 0" color="medium">
            <p>Aucun emprunt en cours.</p>
          </ion-text>

          <ion-list v-else>
            <ion-item v-for="emprunt in empruntsEnCours" :key="emprunt.id">
              <ion-label>
                <h2>{{ titreLivre(emprunt.data().livreId) }}</h2>
                <p>Membre : {{ nomUtilisateur(emprunt.data().utilisateurId) }}</p>
                <p>Exemplaire : {{ codeLisibleExemplaire(emprunt.data().exemplaireId) }}</p>
                <ion-button
                  size="small"
                  :disabled="retourEnCoursId !== null || demandeEnCoursId !== null"
                  @click="enregistrerRetour(emprunt.id)"
                >
                  {{ retourEnCoursId === emprunt.id
                    ? 'Enregistrement…'
                    : 'Enregistrer le retour' }}
                </ion-button>
              </ion-label>
            </ion-item>
          </ion-list>
        </ion-card-content>
      </ion-card>

      <ion-card>
        <ion-card-header>
          <ion-card-title>Demandes d’emprunt en attente</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <ion-button
            fill="outline"
            :disabled="chargementDemandes"
            @click="chargerDemandes"
          >
            Actualiser les demandes
          </ion-button>

          <div v-if="chargementDemandes" class="etat">
            <ion-spinner name="crescent" />
            <ion-text color="medium">Chargement des demandes…</ion-text>
          </div>
          <ion-text v-else-if="erreurDemandes" color="danger">
            <p>{{ erreurDemandes }}</p>
          </ion-text>
          <ion-text v-else-if="demandes.length === 0" color="medium">
            <p>Aucune demande en attente.</p>
          </ion-text>

          <ion-list v-else>
            <ion-item v-for="demande in demandes" :key="demande.id">
              <ion-label>
                <h2>{{ titreLivre(demande.data().livreId) }}</h2>
                <p>Membre : {{ nomUtilisateur(demande.data().utilisateurId) }}</p>
                <p>Exemplaire : {{ codeLisibleExemplaire(demande.data().exemplaireId) }}</p>
                <div class="actions-demande">
                  <ion-button
                    size="small"
                    :disabled="demandeEnCoursId !== null || retourEnCoursId !== null"
                    @click="traiterDemande(demande.id, true)"
                  >
                    Accepter
                  </ion-button>
                  <ion-button
                    size="small"
                    color="medium"
                    fill="outline"
                    :disabled="demandeEnCoursId !== null || retourEnCoursId !== null"
                    @click="traiterDemande(demande.id, false)"
                  >
                    Refuser
                  </ion-button>
                </div>
              </ion-label>
            </ion-item>
          </ion-list>
        </ion-card-content>
      </ion-card>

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

          <ion-text v-if="categories.length === 0 && !chargementCategories" color="medium">
            <p>Crée d’abord une catégorie pour pouvoir ajouter un livre.</p>
          </ion-text>
        </ion-card-content>
      </ion-card>

      <ion-text v-if="message" color="success"><p>{{ message }}</p></ion-text>
      <ion-text v-if="erreur" color="danger"><p>{{ erreur }}</p></ion-text>
      <ion-text v-if="erreurCategories" color="danger">
        <p>{{ erreurCategories }}</p>
      </ion-text>
      <ion-text v-if="erreurLivres" color="danger">
        <p>{{ erreurLivres }}</p>
      </ion-text>
      <ion-text v-if="messageDemande" color="success"><p>{{ messageDemande }}</p></ion-text>
      <ion-text v-if="erreurTraitement" color="danger">
        <p>{{ erreurTraitement }}</p>
      </ion-text>
      <ion-text v-if="messageRetour" color="success"><p>{{ messageRetour }}</p></ion-text>
      <ion-text v-if="erreurRetour" color="danger"><p>{{ erreurRetour }}</p></ion-text>
      <ion-text v-if="erreurUtilisateurs" color="danger">
        <p>{{ erreurUtilisateurs }}</p>
      </ion-text>
      <ion-text v-if="erreurExemplaires" color="danger">
        <p>{{ erreurExemplaires }}</p>
      </ion-text>

      <ion-list v-if="categories.length > 0">
        <ion-list-header>Catégories existantes</ion-list-header>
        <ion-item v-for="categorie in categories" :key="categorie.id">
          <ion-label>{{ categorie.data().nom }}</ion-label>
        </ion-item>
      </ion-list>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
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
  IonList,
  IonListHeader,
  IonItem,
  IonLabel,
  IonSpinner,
  onIonViewWillEnter,
} from '@ionic/vue';
import {
  chargerCategories,
  chargerExemplaires,
  chargerLivres,
} from '@/services/catalogue';
import {
  ajouterCategorie,
  ajouterLivreAvecExemplaires,
} from '@/services/gestionCatalogue';
import {
  accepterDemande,
  chargerDemandesEnAttente,
  refuserDemande,
  chargerEmpruntsEnCours,
  retournerEmprunt,
} from '@/services/emprunts';
import { chargerProfilsUtilisateurs } from '@/services/profil';
import type {
  Categorie,
  Emprunt,
  Exemplaire,
  Livre,
  Utilisateur,
} from '@/models/firestore';
import type { QueryDocumentSnapshot } from 'firebase/firestore';

const categories = ref<QueryDocumentSnapshot<Categorie>[]>([]);
const livres = ref<QueryDocumentSnapshot<Livre>[]>([]);
const demandes = ref<QueryDocumentSnapshot<Emprunt>[]>([]);
const empruntsEnCours = ref<QueryDocumentSnapshot<Emprunt>[]>([]);
const exemplaires = ref<QueryDocumentSnapshot<Exemplaire>[]>([]);
const profilsUtilisateurs = ref<QueryDocumentSnapshot<Utilisateur>[]>([]);
const nomCategorie = ref('');
const titre = ref('');
const auteur = ref('');
const description = ref('');
const categorieId = ref('');
const nombreExemplaires = ref('1');
const chargementCategories = ref(true);
const chargementDemandes = ref(true);
const chargementEmpruntsEnCours = ref(true);
const enregistrement = ref(false);
const demandeEnCoursId = ref<string | null>(null);
const retourEnCoursId = ref<string | null>(null);
const message = ref('');
const erreur = ref('');
const erreurCategories = ref('');
const erreurLivres = ref('');
const messageDemande = ref('');
const erreurDemandes = ref('');
const erreurTraitement = ref('');
const erreurEmpruntsEnCours = ref('');
const messageRetour = ref('');
const erreurRetour = ref('');
const erreurUtilisateurs = ref('');
const erreurExemplaires = ref('');

const titresLivres = computed(
  () => new Map(livres.value.map((livre) => [livre.id, livre.data().titre])),
);
const nomsUtilisateurs = computed(
  () => new Map(profilsUtilisateurs.value.map((profil) => [profil.id, profil.data().nom])),
);
const codesExemplaires = computed(
  () => new Map(exemplaires.value.map(
    (exemplaire) => [exemplaire.id, exemplaire.data().codeExemplaire],
  )),
);

function titreLivre(livreId: string): string {
  return titresLivres.value.get(livreId) ?? 'Livre indisponible dans le catalogue';
}

function nomUtilisateur(uid: string): string {
  return nomsUtilisateurs.value.get(uid) || 'Nom non renseigné';
}

function codeLisibleExemplaire(exemplaireId: string): string {
  return codesExemplaires.value.get(exemplaireId) ?? 'Code inconnu';
}

async function chargerListeCategories(): Promise<void> {
  chargementCategories.value = true;
  erreurCategories.value = '';

  try {
    categories.value = await chargerCategories();
  } catch (cause) {
    erreurCategories.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger les catégories.';
  } finally {
    chargementCategories.value = false;
  }
}

async function chargerListeLivres(): Promise<void> {
  erreurLivres.value = '';
  try {
    livres.value = await chargerLivres();
  } catch (cause) {
    erreurLivres.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger les livres.';
  }
}

async function chargerListeUtilisateurs(): Promise<void> {
  erreurUtilisateurs.value = '';
  try {
    profilsUtilisateurs.value = await chargerProfilsUtilisateurs();
  } catch (cause) {
    erreurUtilisateurs.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger les noms des utilisateurs.';
  }
}

async function chargerListeExemplaires(): Promise<void> {
  erreurExemplaires.value = '';
  try {
    exemplaires.value = await chargerExemplaires();
  } catch (cause) {
    erreurExemplaires.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger les codes des exemplaires.';
  }
}

async function chargerDemandes(): Promise<void> {
  chargementDemandes.value = true;
  erreurDemandes.value = '';

  try {
    demandes.value = await chargerDemandesEnAttente();
  } catch (cause) {
    erreurDemandes.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger les demandes.';
  } finally {
    chargementDemandes.value = false;
  }
}

async function chargerListeEmpruntsEnCours(): Promise<void> {
  chargementEmpruntsEnCours.value = true;
  erreurEmpruntsEnCours.value = '';

  try {
    empruntsEnCours.value = await chargerEmpruntsEnCours();
  } catch (cause) {
    erreurEmpruntsEnCours.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger les emprunts en cours.';
  } finally {
    chargementEmpruntsEnCours.value = false;
  }
}

async function traiterDemande(empruntId: string, accepter: boolean): Promise<void> {
  demandeEnCoursId.value = empruntId;
  erreurTraitement.value = '';
  messageDemande.value = '';

  try {
    if (accepter) {
      await accepterDemande(empruntId);
      messageDemande.value = 'Demande acceptée ; l’exemplaire est maintenant emprunté.';
    } else {
      await refuserDemande(empruntId);
      messageDemande.value = 'Demande refusée.';
    }
    await chargerDemandes();
  } catch (cause) {
    erreurTraitement.value = cause instanceof Error
      ? cause.message
      : 'Impossible de traiter cette demande.';
  } finally {
    demandeEnCoursId.value = null;
  }
}

async function enregistrerRetour(empruntId: string): Promise<void> {
  retourEnCoursId.value = empruntId;
  erreurRetour.value = '';
  messageRetour.value = '';

  try {
    await retournerEmprunt(empruntId);
    messageRetour.value = 'Retour enregistré ; l’exemplaire est de nouveau disponible.';
    await chargerListeEmpruntsEnCours();
  } catch (cause) {
    erreurRetour.value = cause instanceof Error
      ? cause.message
      : 'Impossible d’enregistrer le retour.';
  } finally {
    retourEnCoursId.value = null;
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
    await chargerListeCategories();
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
    await chargerListeLivres();
  } catch (cause) {
    erreur.value = cause instanceof Error
      ? cause.message
      : 'Impossible d’ajouter le livre.';
  } finally {
    enregistrement.value = false;
  }
}

onIonViewWillEnter(() => {
  void chargerListeCategories();
  void chargerListeLivres();
  void chargerListeExemplaires();
  void chargerListeUtilisateurs();
  void chargerDemandes();
  void chargerListeEmpruntsEnCours();
});
</script>

<style scoped>
.etat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 1rem 0;
  text-align: center;
}

.actions-demande {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.5rem;
}
</style>
