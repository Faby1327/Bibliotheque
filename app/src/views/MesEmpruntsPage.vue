<template>
  <ion-page>
    <ion-header class="bib-head">
      <div class="hero">
        <div class="hero-barre">
          <h1 class="hero-titre">Mes emprunts</h1>
        </div>
      </div>
    </ion-header>

    <ion-content class="bib-content">
      <div class="page">
        <div v-if="chargement" class="etat">
          <ion-spinner name="crescent" />
          <span>Chargement de vos emprunts…</span>
        </div>
        <div v-else-if="erreur" class="etat">
          <span class="note--erreur">{{ erreur }}</span>
          <button type="button" class="btn btn--primaire btn--petit" @click="charger">
            Réessayer
          </button>
        </div>
        <p v-else-if="emprunts.length === 0" class="note note--info" style="padding: 0 18px">
          Vous n’avez pas encore de demande ni d’emprunt.
        </p>

        <div v-else class="liste">
          <article v-for="emprunt in emprunts" :key="emprunt.id" class="carte-livre">
            <div v-if="livrePour(emprunt.data().livreId)?.couvertureBase64" class="couverture">
              <img
                :src="livrePour(emprunt.data().livreId)?.couvertureBase64"
                :alt="`Couverture de ${titreLivre(emprunt.data().livreId)}`"
              />
            </div>
            <div v-else class="couverture" aria-hidden="true">
              {{ titreLivre(emprunt.data().livreId) }}
            </div>
            <div class="carte-corps">
              <h2 class="carte-titre-livre">{{ titreLivre(emprunt.data().livreId) }}</h2>
              <p class="carte-sous-titre">
                {{ livrePour(emprunt.data().livreId)?.auteur ?? 'Auteur non renseigné' }}
                · {{ categorieLivre(emprunt.data().livreId) }}
              </p>
              <span class="pastille" :class="`pastille--${emprunt.data().statut}`">
                {{ libelleStatut(emprunt.data().statut) }}
              </span>
              <p class="ligne-info">
                <ion-icon :icon="calendarOutline" />
                Demande envoyée : {{ formaterDate(emprunt.data().creeLe) }}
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
            </div>
          </article>
        </div>

        <p class="bonne-lecture">Bonne lecture !</p>
        <div class="deco deco--ouvert" />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import {
  IonPage,
  IonHeader,
  IonContent,
  IonSpinner,
  IonIcon,
  onIonViewWillEnter,
} from '@ionic/vue';
import {
  calendarOutline,
  checkmarkCircleOutline,
  checkmarkDoneOutline,
  timeOutline,
} from 'ionicons/icons';
import { utilisateurConnecte } from '@/services/auth';
import {
  chargerCategorieParId,
  chargerLivreParId,
} from '@/services/catalogue';
import {
  chargerEmpruntsUtilisateur,
} from '@/services/emprunts';
import type {
  Categorie,
  Emprunt,
  Livre,
  StatutEmprunt,
} from '@/models/firestore';
import type { QueryDocumentSnapshot } from 'firebase/firestore';
import type { Timestamp } from 'firebase/firestore';

const emprunts = ref<QueryDocumentSnapshot<Emprunt>[]>([]);
const livres = ref(new Map<string, Livre>());
const categories = ref(new Map<string, Categorie>());
const chargement = ref(true);
const erreur = ref<string | null>(null);

type CouleurStatut = 'warning' | 'danger' | 'primary' | 'success';

function livrePour(livreId: string): Livre | undefined {
  return livres.value.get(livreId);
}

function titreLivre(livreId: string): string {
  return livrePour(livreId)?.titre ?? 'Livre indisponible dans le catalogue';
}

function categorieLivre(livreId: string): string {
  const livre = livrePour(livreId);
  return livre ? categories.value.get(livre.categorieId)?.nom ?? 'Catégorie inconnue' : '—';
}

function libelleStatut(statut: StatutEmprunt): string {
  switch (statut) {
    case 'en_attente':
      return 'Demande en attente';
    case 'refuse':
      return 'Demande refusée';
    case 'en_cours':
      return 'Emprunt en cours';
    case 'retourne':
      return 'Livre retourné';
  }
}

function couleurStatut(statut: StatutEmprunt): CouleurStatut {
  switch (statut) {
    case 'en_attente':
      return 'warning';
    case 'refuse':
      return 'danger';
    case 'en_cours':
      return 'primary';
    case 'retourne':
      return 'success';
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

async function charger(): Promise<void> {
  chargement.value = true;
  erreur.value = null;
  livres.value = new Map();
  categories.value = new Map();

  try {
    const uid = utilisateurConnecte.value?.uid;
    if (!uid) throw new Error('Connecte-toi pour consulter tes emprunts.');
    const empruntsCharges = await chargerEmpruntsUtilisateur(uid);
    const identifiantsLivres = [...new Set(
      empruntsCharges.map((emprunt) => emprunt.data().livreId),
    )];
    const livresCharges = await Promise.all(
      identifiantsLivres.map(async (id) => [id, await chargerLivreParId(id)] as const),
    );
    const livresParId = new Map<string, Livre>();
    for (const [id, livre] of livresCharges) {
      if (livre) livresParId.set(id, livre);
    }
    const identifiantsCategories = [...new Set(
      [...livresParId.values()].map((livre) => livre.categorieId),
    )];
    const categoriesChargees = await Promise.all(
      identifiantsCategories.map(async (id) => [id, await chargerCategorieParId(id)] as const),
    );

    emprunts.value = empruntsCharges;
    livres.value = livresParId;
    const categoriesParId = new Map<string, Categorie>();
    for (const [id, categorie] of categoriesChargees) {
      if (categorie) categoriesParId.set(id, categorie);
    }
    categories.value = categoriesParId;
  } catch (cause) {
    erreur.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger tes emprunts.';
  } finally {
    chargement.value = false;
  }
}

onIonViewWillEnter(charger);
</script>

<style scoped>
.carte-livre .couverture img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
