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
          <button type="button" class="btn btn--primaire btn--petit" @click="charger">Réessayer</button>
        </div>

        <p v-else-if="emprunts.length === 0" class="note note--info" style="padding: 0 18px">
          Vous n’avez pas encore de demande ni d’emprunt.
        </p>

        <div v-else class="liste">
          <article v-for="emprunt in emprunts" :key="emprunt.id" class="carte-livre">
            <div class="couverture" aria-hidden="true">{{ titreLivre(emprunt.data().livreId) }}</div>
            <div class="carte-corps">
              <h3 class="carte-titre-livre">{{ titreLivre(emprunt.data().livreId) }}</h3>
              <span class="pastille" :class="`pastille--${emprunt.data().statut}`">
                {{ libelleStatut(emprunt.data().statut) }}
              </span>
            </div>
            <ion-icon class="carte-menu" :icon="ellipsisVertical" />
          </article>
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
  IonSpinner,
  IonIcon,
  onIonViewWillEnter,
} from '@ionic/vue';
import { ellipsisVertical } from 'ionicons/icons';
import { utilisateurConnecte } from '@/services/auth';
import { chargerLivres } from '@/services/catalogue';
import {
  chargerEmpruntsUtilisateur,
} from '@/services/emprunts';
import type { Emprunt, Livre, StatutEmprunt } from '@/models/firestore';
import type { QueryDocumentSnapshot } from 'firebase/firestore';

const emprunts = ref<QueryDocumentSnapshot<Emprunt>[]>([]);
const livres = ref<QueryDocumentSnapshot<Livre>[]>([]);
const chargement = ref(true);
const erreur = ref<string | null>(null);

const titresLivres = computed(
  () => new Map(livres.value.map((livre) => [livre.id, livre.data().titre])),
);

function titreLivre(livreId: string): string {
  return titresLivres.value.get(livreId) ?? 'Livre indisponible dans le catalogue';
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

async function charger(): Promise<void> {
  chargement.value = true;
  erreur.value = null;

  try {
    const uid = utilisateurConnecte.value?.uid;
    if (!uid) throw new Error('Connecte-toi pour consulter tes emprunts.');
    const [empruntsCharges, livresCharges] = await Promise.all([
      chargerEmpruntsUtilisateur(uid),
      chargerLivres(),
    ]);
    emprunts.value = empruntsCharges;
    livres.value = livresCharges;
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
