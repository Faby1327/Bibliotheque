<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Gestion des emprunts</ion-title>
      </ion-toolbar>
      <ion-toolbar>
        <ion-segment v-model="statutChoisi" scrollable @ion-change="chargerEmprunts">
          <ion-segment-button value="en_attente">
            <ion-label>En attente</ion-label>
          </ion-segment-button>
          <ion-segment-button value="en_cours">
            <ion-label>En cours</ion-label>
          </ion-segment-button>
          <ion-segment-button value="refuse">
            <ion-label>Refusés</ion-label>
          </ion-segment-button>
          <ion-segment-button value="retourne">
            <ion-label>Retournés</ion-label>
          </ion-segment-button>
        </ion-segment>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>{{ libelleStatut(statutChoisi) }}</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <ion-button
            fill="outline"
            :disabled="chargement"
            @click="chargerEmprunts"
          >
            Actualiser
          </ion-button>

          <div v-if="chargement" class="etat">
            <ion-spinner name="crescent" />
            <ion-text color="medium">Chargement…</ion-text>
          </div>
          <ion-text v-else-if="erreurChargement" color="danger">
            <p>{{ erreurChargement }}</p>
          </ion-text>
          <ion-text v-else-if="emprunts.length === 0" color="medium">
            <p>{{ messageVide(statutChoisi) }}</p>
          </ion-text>

          <ion-list v-else>
            <ion-item v-for="emprunt in emprunts" :key="emprunt.id">
              <ion-label>
                <h2>{{ titreLivre(emprunt.data().livreId) }}</h2>
                <p>Membre : {{ nomUtilisateur(emprunt.data().utilisateurId) }}</p>
                <p>Exemplaire : {{ codeLisibleExemplaire(emprunt.data().exemplaireId) }}</p>
                <div v-if="statutChoisi === 'en_attente'" class="actions-demande">
                  <ion-button
                    size="small"
                    :disabled="demandeEnCoursId !== null || retourEnCoursId !== null"
                    @click="traiterDemande(emprunt.id, true)"
                  >
                    Accepter
                  </ion-button>
                  <ion-button
                    size="small"
                    color="medium"
                    fill="outline"
                    :disabled="demandeEnCoursId !== null || retourEnCoursId !== null"
                    @click="traiterDemande(emprunt.id, false)"
                  >
                    Refuser
                  </ion-button>
                </div>
                <ion-button
                  v-else-if="statutChoisi === 'en_cours'"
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

      <ion-text v-if="erreurLivres" color="danger">
        <p>{{ erreurLivres }}</p>
      </ion-text>
      <ion-text v-if="messageOperation" color="success"><p>{{ messageOperation }}</p></ion-text>
      <ion-text v-if="erreurTraitement" color="danger">
        <p>{{ erreurTraitement }}</p>
      </ion-text>
      <ion-text v-if="erreurRetour" color="danger"><p>{{ erreurRetour }}</p></ion-text>
      <ion-text v-if="erreurUtilisateurs" color="danger">
        <p>{{ erreurUtilisateurs }}</p>
      </ion-text>
      <ion-text v-if="erreurExemplaires" color="danger">
        <p>{{ erreurExemplaires }}</p>
      </ion-text>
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
  IonButton,
  IonText,
  IonSegment,
  IonSegmentButton,
  IonList,
  IonItem,
  IonLabel,
  IonSpinner,
  onIonViewWillEnter,
} from '@ionic/vue';
import {
  chargerExemplaires,
  chargerLivres,
} from '@/services/catalogue';
import {
  accepterDemande,
  refuserDemande,
  chargerEmpruntsParStatut,
  retournerEmprunt,
} from '@/services/emprunts';
import { chargerProfilsUtilisateurs } from '@/services/profil';
import type {
  Emprunt,
  Exemplaire,
  Livre,
  StatutEmprunt,
  Utilisateur,
} from '@/models/firestore';
import type { QueryDocumentSnapshot } from 'firebase/firestore';

const livres = ref<QueryDocumentSnapshot<Livre>[]>([]);
const emprunts = ref<QueryDocumentSnapshot<Emprunt>[]>([]);
const exemplaires = ref<QueryDocumentSnapshot<Exemplaire>[]>([]);
const profilsUtilisateurs = ref<QueryDocumentSnapshot<Utilisateur>[]>([]);
const statutChoisi = ref<StatutEmprunt>('en_attente');
const chargement = ref(true);
const demandeEnCoursId = ref<string | null>(null);
const retourEnCoursId = ref<string | null>(null);
const erreurLivres = ref('');
const erreurChargement = ref('');
const messageOperation = ref('');
const erreurTraitement = ref('');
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

function libelleStatut(statut: StatutEmprunt): string {
  switch (statut) {
    case 'en_attente':
      return 'Demandes en attente';
    case 'en_cours':
      return 'Emprunts en cours';
    case 'refuse':
      return 'Demandes refusées';
    case 'retourne':
      return 'Emprunts retournés';
  }
}

function messageVide(statut: StatutEmprunt): string {
  switch (statut) {
    case 'en_attente':
      return 'Aucune demande en attente.';
    case 'en_cours':
      return 'Aucun emprunt en cours.';
    case 'refuse':
      return 'Aucune demande refusée.';
    case 'retourne':
      return 'Aucun emprunt retourné.';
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

async function chargerEmprunts(): Promise<void> {
  chargement.value = true;
  erreurChargement.value = '';

  try {
    emprunts.value = await chargerEmpruntsParStatut(statutChoisi.value);
  } catch (cause) {
    erreurChargement.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger les emprunts.';
  } finally {
    chargement.value = false;
  }
}

async function traiterDemande(empruntId: string, accepter: boolean): Promise<void> {
  demandeEnCoursId.value = empruntId;
  erreurTraitement.value = '';
  messageOperation.value = '';

  try {
    if (accepter) {
      await accepterDemande(empruntId);
      messageOperation.value = 'Demande acceptée ; l’exemplaire est maintenant emprunté.';
    } else {
      await refuserDemande(empruntId);
      messageOperation.value = 'Demande refusée.';
    }
    await chargerEmprunts();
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
  messageOperation.value = '';

  try {
    await retournerEmprunt(empruntId);
    messageOperation.value = 'Retour enregistré ; l’exemplaire est de nouveau disponible.';
    await chargerEmprunts();
  } catch (cause) {
    erreurRetour.value = cause instanceof Error
      ? cause.message
      : 'Impossible d’enregistrer le retour.';
  } finally {
    retourEnCoursId.value = null;
  }
}

onIonViewWillEnter(() => {
  void chargerListeLivres();
  void chargerListeExemplaires();
  void chargerListeUtilisateurs();
  void chargerEmprunts();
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
