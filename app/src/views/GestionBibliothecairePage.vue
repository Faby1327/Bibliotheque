<template>
  <ion-page>
    <ion-header class="bib-head">
      <div class="hero">
        <div class="hero-barre">
          <h1 class="hero-titre">Gestion des emprunts</h1>
          <button
            type="button"
            class="hero-icone"
            aria-label="Actualiser les emprunts"
            :disabled="chargement"
            @click="actualiser"
          >
            <ion-icon :icon="refreshOutline" />
          </button>
        </div>
        <div class="onglets">
          <button
            v-for="statut in statuts"
            :key="statut.valeur"
            type="button"
            class="onglet"
            :class="{ 'onglet--actif': statutChoisi === statut.valeur }"
            @click="choisirStatut(statut.valeur)"
          >
            {{ statut.libelle }}
            <span v-if="compteurs[statut.valeur] !== undefined" class="compteur">
              {{ compteurs[statut.valeur] }}
            </span>
          </button>
        </div>
      </div>
    </ion-header>

    <ion-content class="bib-content">
      <div class="page">
        <div v-if="chargement" class="etat">
          <ion-spinner name="crescent" />
          <span>Chargement…</span>
        </div>
        <p v-else-if="erreurChargement" class="note note--erreur page-corps">
          {{ erreurChargement }}
        </p>
        <p v-else-if="emprunts.length === 0" class="note note--info page-corps">
          {{ messageVide(statutChoisi) }}
        </p>

        <div v-else class="liste">
          <article v-for="emprunt in emprunts" :key="emprunt.id" class="carte-livre">
            <div v-if="couvertureLivre(emprunt.data().livreId)" class="couverture">
              <img
                :src="couvertureLivre(emprunt.data().livreId)"
                :alt="`Couverture de ${titreLivre(emprunt.data().livreId)}`"
              />
            </div>
            <div v-else class="couverture" aria-hidden="true">
              {{ titreLivre(emprunt.data().livreId) }}
            </div>
            <div class="carte-corps">
              <h2 class="carte-titre-livre">{{ titreLivre(emprunt.data().livreId) }}</h2>
              <p class="carte-sous-titre">{{ auteurLivre(emprunt.data().livreId) }}</p>
              <span class="pastille" :class="`pastille--${emprunt.data().statut}`">
                {{ libelleStatutCarte(emprunt.data().statut) }}
              </span>
              <p class="ligne-info">
                <ion-icon :icon="personOutline" />
                Membre : {{ nomUtilisateur(emprunt.data().utilisateurId) }}
              </p>
              <p class="ligne-info">
                <ion-icon :icon="bookmarkOutline" />
                Exemplaire : {{ codeLisibleExemplaire(emprunt.data().exemplaireId) }}
              </p>
              <p class="ligne-info">
                <ion-icon :icon="calendarOutline" />
                Demande reçue : {{ formaterDate(emprunt.data().creeLe) }}
              </p>
              <p v-if="emprunt.data().traiteLe" class="ligne-info">
                <ion-icon :icon="checkmarkCircleOutline" />
                {{ emprunt.data().statut === 'refuse' ? 'Refusée le :' : 'Acceptée le :' }}
                {{ formaterDate(emprunt.data().traiteLe) }}
              </p>
              <p v-if="emprunt.data().dateEcheance" class="ligne-info">
                <ion-icon :icon="timeOutline" />
                Date d’échéance : {{ formaterDate(emprunt.data().dateEcheance) }}
              </p>
              <p v-if="emprunt.data().dateRetour" class="ligne-info">
                <ion-icon :icon="checkmarkDoneOutline" />
                Retourné le : {{ formaterDate(emprunt.data().dateRetour) }}
              </p>
              <div v-if="statutChoisi === 'en_attente'" class="actions actions--paire">
                <button
                  type="button"
                  class="btn btn--primaire btn--petit"
                  :disabled="demandeEnCoursId !== null || retourEnCoursId !== null"
                  @click="traiterDemande(emprunt.id, true)"
                >
                  <ion-icon :icon="checkmarkOutline" />
                  Accepter
                </button>
                <button
                  type="button"
                  class="btn btn--contour btn--petit"
                  :disabled="demandeEnCoursId !== null || retourEnCoursId !== null"
                  @click="traiterDemande(emprunt.id, false)"
                >
                  <ion-icon :icon="closeOutline" />
                  Refuser
                </button>
              </div>
              <div v-else-if="statutChoisi === 'en_cours'" class="actions">
                <button
                  type="button"
                  class="btn btn--primaire btn--petit"
                  :disabled="retourEnCoursId !== null || demandeEnCoursId !== null"
                  @click="enregistrerRetour(emprunt.id)"
                >
                  <ion-icon :icon="arrowUndoOutline" />
                  {{ retourEnCoursId === emprunt.id
                    ? 'Enregistrement…'
                    : 'Enregistrer le retour' }}
                </button>
              </div>
            </div>
          </article>
        </div>

        <div class="page-corps">
          <p v-if="erreurLivres" class="note note--erreur">{{ erreurLivres }}</p>
          <p v-if="erreurUtilisateurs" class="note note--erreur">{{ erreurUtilisateurs }}</p>
          <p v-if="erreurExemplaires" class="note note--erreur">{{ erreurExemplaires }}</p>
          <p v-if="erreurCompteurs" class="note note--erreur">{{ erreurCompteurs }}</p>
          <p v-if="messageOperation" class="note note--ok">{{ messageOperation }}</p>
          <p v-if="erreurTraitement" class="note note--erreur">{{ erreurTraitement }}</p>
          <p v-if="erreurRetour" class="note note--erreur">{{ erreurRetour }}</p>
        </div>
        <p class="bonne-lecture">Bonne lecture !</p>
        <div class="deco deco--ouvert" />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  IonPage,
  IonHeader,
  IonContent,
  IonIcon,
  IonSpinner,
  onIonViewWillEnter,
} from '@ionic/vue';
import {
  arrowUndoOutline,
  bookmarkOutline,
  calendarOutline,
  checkmarkCircleOutline,
  checkmarkDoneOutline,
  checkmarkOutline,
  closeOutline,
  personOutline,
  refreshOutline,
  timeOutline,
} from 'ionicons/icons';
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
import type { Timestamp } from 'firebase/firestore';

const livres = ref<QueryDocumentSnapshot<Livre>[]>([]);
const emprunts = ref<QueryDocumentSnapshot<Emprunt>[]>([]);
const exemplaires = ref<QueryDocumentSnapshot<Exemplaire>[]>([]);
const profilsUtilisateurs = ref<QueryDocumentSnapshot<Utilisateur>[]>([]);
const statutChoisi = ref<StatutEmprunt>('en_attente');
const statuts: { valeur: StatutEmprunt; libelle: string }[] = [
  { valeur: 'en_attente', libelle: 'En attente' },
  { valeur: 'en_cours', libelle: 'En cours' },
  { valeur: 'refuse', libelle: 'Refusés' },
  { valeur: 'retourne', libelle: 'Retournés' },
];
const compteurs = ref<Partial<Record<StatutEmprunt, number>>>({});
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
const erreurCompteurs = ref('');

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

function auteurLivre(livreId: string): string {
  return livres.value.find((livre) => livre.id === livreId)?.data().auteur
    ?? 'Auteur non renseigné';
}

function couvertureLivre(livreId: string): string | undefined {
  return livres.value.find((livre) => livre.id === livreId)?.data().couvertureBase64;
}

function nomUtilisateur(uid: string): string {
  return nomsUtilisateurs.value.get(uid) || 'Nom non renseigné';
}

function codeLisibleExemplaire(exemplaireId: string): string {
  return codesExemplaires.value.get(exemplaireId) ?? 'Code inconnu';
}

function libelleStatutCarte(statut: StatutEmprunt): string {
  switch (statut) {
    case 'en_attente':
      return 'En attente';
    case 'en_cours':
      return 'En cours';
    case 'refuse':
      return 'Refusé';
    case 'retourne':
      return 'Retourné';
  }
}

function formaterDate(date?: Timestamp): string {
  if (!date) return '—';

  return date.toDate().toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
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

async function chargerCompteurs(): Promise<void> {
  erreurCompteurs.value = '';

  try {
    const resultats = await Promise.all(
      statuts.map((statut) => chargerEmpruntsParStatut(statut.valeur)),
    );
    const nombres: Partial<Record<StatutEmprunt, number>> = {};
    statuts.forEach((statut, index) => {
      nombres[statut.valeur] = resultats[index].length;
    });
    compteurs.value = nombres;
  } catch (cause) {
    compteurs.value = {};
    erreurCompteurs.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger les compteurs d’emprunts.';
  }
}

function choisirStatut(statut: StatutEmprunt): void {
  statutChoisi.value = statut;
  void chargerEmprunts();
}

async function actualiser(): Promise<void> {
  await Promise.all([chargerEmprunts(), chargerCompteurs()]);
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
    await actualiser();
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
    await actualiser();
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
  void chargerCompteurs();
});
</script>

<style scoped>
.carte-livre .couverture {
  width: 108px;
}

.actions--paire {
  flex-wrap: nowrap;
  align-self: stretch;
}

.actions--paire .btn {
  flex: 1;
  min-width: 0;
  padding: 0 8px;
}

.carte-livre .couverture img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
