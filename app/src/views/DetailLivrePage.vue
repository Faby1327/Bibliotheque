<template>
  <ion-page>
    <ion-header class="bib-head">
      <div class="hero">
        <div class="hero-barre">
          <ion-buttons>
            <ion-back-button default-href="/tabs/catalogue" text="" />
          </ion-buttons>
          <h1 class="hero-titre">Détail du livre</h1>
        </div>
      </div>
    </ion-header>

    <ion-content class="bib-content">
      <div class="page-corps">
        <div v-if="chargement" class="etat">
          <ion-spinner name="crescent" />
          <span>Chargement du livre…</span>
        </div>
        <div v-else-if="erreur" class="etat">
          <span class="note--erreur">{{ erreur }}</span>
          <button type="button" class="btn btn--primaire btn--petit" @click="charger">
            Réessayer
          </button>
        </div>
        <section v-else-if="livre" class="carte-formulaire detail-livre">
          <div v-if="livre.couvertureBase64" class="couverture-detail">
            <img
              :src="livre.couvertureBase64"
              :alt="`Couverture de ${livre.titre}`"
            />
          </div>
          <h2 class="detail-titre">{{ livre.titre }}</h2>
          <p class="detail-sous-titre">
            {{ livre.auteur }} · {{ categorie?.nom ?? 'Catégorie inconnue' }}
          </p>
          <h3>Description</h3>
          <p>{{ livre.description }}</p>
          <p class="disponibilite">
            {{ nombreExemplairesDisponibles > 0
              ? `${nombreExemplairesDisponibles} exemplaire(s) disponible(s)`
              : 'Aucun exemplaire disponible' }}
          </p>
          <button
            v-if="role === 'membre'"
            type="button"
            class="btn btn--primaire btn--bloc"
            :disabled="nombreExemplairesDisponibles === 0 || demandeEnCours || statutEmpruntActif !== null"
            @click="demander"
          >
            {{ statutEmpruntActif === 'en_cours'
              ? 'Emprunt en cours'
              : statutEmpruntActif === 'en_attente'
                ? 'Demande en attente'
                : demandeEnCours
                ? 'Envoi en cours…'
                : nombreExemplairesDisponibles === 0
                  ? 'Indisponible'
                  : 'Demander un emprunt' }}
          </button>
          <p v-if="messageDemande" class="note note--ok">{{ messageDemande }}</p>
          <p v-if="erreurDemande" class="note note--erreur">{{ erreurDemande }}</p>
        </section>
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
  IonSpinner,
  onIonViewWillEnter,
} from '@ionic/vue';
import { useRoute } from 'vue-router';
import {
  chargerCategorieParId,
  chargerExemplairesDisponibles,
  chargerLivreParId,
} from '@/services/catalogue';
import {
  chargerEmpruntsActifsUtilisateur,
  demanderEmprunt,
  type StatutEmpruntActif,
} from '@/services/emprunts';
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
const statutEmpruntActif = ref<StatutEmpruntActif | null>(null);
const messageDemande = ref('');
const erreurDemande = ref('');

async function charger(): Promise<void> {
  chargement.value = true;
  erreur.value = '';
  livre.value = null;
  categorie.value = null;
  role.value = null;
  nombreExemplairesDisponibles.value = 0;
  statutEmpruntActif.value = null;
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

    const [categorieChargee, exemplairesCharges, roleCompte, empruntsActifs] = await Promise.all([
      chargerCategorieParId(livreCharge.categorieId),
      chargerExemplairesDisponibles(),
      lireRoleUtilisateur(uid),
      chargerEmpruntsActifsUtilisateur(uid),
    ]);
    livre.value = livreCharge;
    categorie.value = categorieChargee;
    nombreExemplairesDisponibles.value = exemplairesCharges
      .filter((exemplaire) => exemplaire.data().livreId === id)
      .length;
    role.value = roleCompte;
    statutEmpruntActif.value = empruntsActifs.get(id) ?? null;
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
    || statutEmpruntActif.value !== null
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
    statutEmpruntActif.value = 'en_attente';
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
  width: min(100%, 280px);
  aspect-ratio: 2 / 3;
  margin: 1rem auto 0;
  overflow: hidden;
  border-radius: 12px;
  box-shadow: 0 6px 12px rgba(30, 26, 61, 0.2);
}

.couverture-detail img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.detail-livre {
  margin-top: 16px;
}

.detail-titre {
  margin: 14px 0 4px;
  font-size: 1.4rem;
  font-weight: 800;
}

.detail-sous-titre {
  color: var(--texte-doux);
}

.disponibilite {
  margin: 1.25rem 0;
  font-weight: 600;
}
</style>
