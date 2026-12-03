<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/catalogue" />
        </ion-buttons>
        <ion-title>Détail du livre</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div v-if="chargement" class="etat">
        <ion-spinner name="crescent" />
        <ion-text color="medium">Chargement du livre…</ion-text>
      </div>

      <div v-else-if="erreur" class="etat">
        <ion-text color="danger">{{ erreur }}</ion-text>
        <ion-button @click="charger">Réessayer</ion-button>
      </div>

      <ion-card v-else-if="livre">
        <img
          v-if="livre.couvertureBase64"
          class="couverture-detail"
          :src="livre.couvertureBase64"
          :alt="`Couverture de ${livre.titre}`"
        />
        <ion-card-header>
          <ion-card-title>{{ livre.titre }}</ion-card-title>
          <ion-card-subtitle>
            {{ livre.auteur }} · {{ categorie?.nom ?? 'Catégorie inconnue' }}
          </ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          <h2>Description</h2>
          <p>{{ livre.description }}</p>
          <p class="disponibilite">
            {{ nombreExemplairesDisponibles > 0
              ? `${nombreExemplairesDisponibles} exemplaire(s) disponible(s)`
              : 'Aucun exemplaire disponible' }}
          </p>
          <ion-button
            v-if="role === 'membre'"
            expand="block"
            :disabled="nombreExemplairesDisponibles === 0 || demandeEnCours || demandeEnvoyee"
            @click="demander"
          >
            {{ demandeEnvoyee
              ? 'Demande envoyée'
              : demandeEnCours
                ? 'Envoi en cours…'
                : nombreExemplairesDisponibles === 0
                  ? 'Indisponible'
                  : 'Demander un emprunt' }}
          </ion-button>
          <ion-text v-if="messageDemande" color="success">
            <p>{{ messageDemande }}</p>
          </ion-text>
          <ion-text v-if="erreurDemande" color="danger">
            <p>{{ erreurDemande }}</p>
          </ion-text>
        </ion-card-content>
      </ion-card>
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
  IonSpinner,
  IonText,
  IonButton,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  onIonViewWillEnter,
} from '@ionic/vue';
import { useRoute } from 'vue-router';
import {
  chargerCategorieParId,
  chargerExemplairesDisponibles,
  chargerLivreParId,
} from '@/services/catalogue';
import { demanderEmprunt } from '@/services/emprunts';
import { utilisateurConnecte } from '@/services/auth';
import { lireRoleUtilisateur } from '@/services/profil';
import type { Categorie, Livre, RoleUtilisateur } from '@/models/firestore';

const route = useRoute();
const livre = ref<Livre | null>(null);
const categorie = ref<Categorie | null>(null);
const role = ref<RoleUtilisateur | null>(null);
const nombreExemplairesDisponibles = ref(0);
const chargement = ref(true);
const erreur = ref('');
const demandeEnCours = ref(false);
const demandeEnvoyee = ref(false);
const messageDemande = ref('');
const erreurDemande = ref('');

async function charger(): Promise<void> {
  chargement.value = true;
  erreur.value = '';
  livre.value = null;
  categorie.value = null;
  role.value = null;
  nombreExemplairesDisponibles.value = 0;
  demandeEnvoyee.value = false;
  messageDemande.value = '';
  erreurDemande.value = '';

  try {
    const id = route.params.id;
    if (typeof id !== 'string' || !id) {
      throw new Error('Identifiant de livre invalide.');
    }
    const uid = utilisateurConnecte.value?.uid;
    if (!uid) {
      throw new Error('Connecte-toi pour consulter les détails du livre.');
    }

    const livreCharge = await chargerLivreParId(id);
    if (!livreCharge) {
      throw new Error('Ce livre est introuvable.');
    }

    const [categorieChargee, exemplairesCharges, roleCompte] = await Promise.all([
      chargerCategorieParId(livreCharge.categorieId),
      chargerExemplairesDisponibles(),
      lireRoleUtilisateur(uid),
    ]);
    livre.value = livreCharge;
    categorie.value = categorieChargee;
    nombreExemplairesDisponibles.value = exemplairesCharges
      .filter((exemplaire) => exemplaire.data().livreId === id)
      .length;
    role.value = roleCompte;
  } catch (cause) {
    erreur.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger le livre.';
  } finally {
    chargement.value = false;
  }
}

async function demander(): Promise<void> {
  if (
    !livre.value
    || role.value !== 'membre'
    || nombreExemplairesDisponibles.value === 0
    || demandeEnCours.value
    || demandeEnvoyee.value
  ) {
    return;
  }

  const livreId = route.params.id;
  if (typeof livreId !== 'string' || !livreId) return;

  demandeEnCours.value = true;
  messageDemande.value = '';
  erreurDemande.value = '';

  try {
    await demanderEmprunt(livreId);
    nombreExemplairesDisponibles.value -= 1;
    demandeEnvoyee.value = true;
    messageDemande.value = `Demande envoyée pour « ${livre.value.titre} ».`;
  } catch (cause) {
    erreurDemande.value = cause instanceof Error
      ? cause.message
      : 'Impossible d’envoyer la demande.';
  } finally {
    demandeEnCours.value = false;
  }
}

onIonViewWillEnter(charger);
</script>

<style scoped>
.etat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem 1rem;
  text-align: center;
}

.couverture-detail {
  display: block;
  width: min(100%, 320px);
  max-height: 440px;
  margin: 1rem auto 0;
  object-fit: contain;
}

.disponibilite {
  margin: 1.25rem 0;
  font-weight: 600;
}
</style>
