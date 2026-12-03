<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Mes emprunts</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div v-if="chargement" class="etat">
        <ion-spinner name="crescent" />
        <ion-text color="medium">Chargement de vos emprunts…</ion-text>
      </div>

      <div v-else-if="erreur" class="etat">
        <ion-text color="danger">{{ erreur }}</ion-text>
        <ion-button @click="charger">Réessayer</ion-button>
      </div>

      <ion-text v-else-if="emprunts.length === 0" color="medium">
        <p>Vous n’avez pas encore de demande ni d’emprunt.</p>
      </ion-text>

      <div v-else>
        <ion-card v-for="emprunt in emprunts" :key="emprunt.id">
          <div class="emprunt-entete">
            <ion-thumbnail
              v-if="livrePour(emprunt.data().livreId)?.couvertureBase64"
              class="couverture-livre"
            >
              <img
                :src="livrePour(emprunt.data().livreId)?.couvertureBase64"
                :alt="`Couverture de ${titreLivre(emprunt.data().livreId)}`"
              />
            </ion-thumbnail>
            <div class="informations-livre">
              <ion-card-title>{{ titreLivre(emprunt.data().livreId) }}</ion-card-title>
              <p>
                {{ livrePour(emprunt.data().livreId)?.auteur ?? 'Auteur non renseigné' }}
                · {{ categorieLivre(emprunt.data().livreId) }}
              </p>
              <ion-chip :color="couleurStatut(emprunt.data().statut)">
                <ion-label>{{ libelleStatut(emprunt.data().statut) }}</ion-label>
              </ion-chip>
            </div>
          </div>

          <ion-card-content>
            <p><strong>Demande envoyée :</strong> {{ formaterDate(emprunt.data().creeLe) }}</p>
            <p v-if="emprunt.data().traiteLe">
              <strong>
                {{ emprunt.data().statut === 'refuse' ? 'Refusée le :' : 'Acceptée le :' }}
              </strong>
              {{ formaterDate(emprunt.data().traiteLe) }}
            </p>
            <p v-if="emprunt.data().dateEcheance">
              <strong>Date d’échéance :</strong> {{ formaterDate(emprunt.data().dateEcheance) }}
            </p>
            <p v-if="emprunt.data().dateRetour">
              <strong>Retourné le :</strong> {{ formaterDate(emprunt.data().dateRetour) }}
            </p>
          </ion-card-content>
        </ion-card>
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
  IonContent,
  IonCard,
  IonCardTitle,
  IonCardContent,
  IonText,
  IonSpinner,
  IonButton,
  IonChip,
  IonThumbnail,
  IonLabel,
  onIonViewWillEnter,
} from '@ionic/vue';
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
.etat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem 1rem;
  text-align: center;
}

.emprunt-entete {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1rem 0;
}

.couverture-livre {
  width: 82px;
  height: 116px;
  flex: 0 0 auto;
  --size: 116px;
}

.couverture-livre img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.informations-livre {
  min-width: 0;
}

.informations-livre p {
  color: var(--ion-color-medium);
}

.informations-livre ion-chip {
  margin-inline-start: 0;
}
</style>
