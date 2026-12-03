<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Catalogue</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div v-if="chargement" class="etat">
        <ion-spinner name="crescent" />
        <ion-text color="medium">Chargement du catalogue…</ion-text>
      </div>

      <div v-else-if="erreur" class="etat">
        <ion-text color="danger">{{ erreur }}</ion-text>
        <ion-button @click="charger">Réessayer</ion-button>
      </div>

      <ion-text v-else-if="livres.length === 0" color="medium">
        <p>Aucun livre n’est encore disponible dans le catalogue.</p>
      </ion-text>

      <ion-list v-else>
        <ion-item
          v-for="livre in livres"
          :key="livre.id"
          :router-link="`/tabs/livres/${livre.id}`"
          :detail="true"
        >
          <ion-thumbnail v-if="livre.data().couvertureBase64" slot="start" class="couverture-livre">
            <img
              :src="livre.data().couvertureBase64"
              :alt="`Couverture de ${livre.data().titre}`"
            />
          </ion-thumbnail>
          <ion-label>
            <h2>{{ livre.data().titre }}</h2>
            <p>{{ livre.data().auteur }} · {{ nomCategorie(livre.data().categorieId) }}</p>
            <p>
              {{ nombreExemplaires(livre.id) > 0
                ? `${nombreExemplaires(livre.id)} exemplaire(s) disponible(s)`
                : 'Aucun exemplaire disponible' }}
            </p>
            <ion-button
              v-if="role === 'membre' && nombreExemplaires(livre.id) > 0"
              size="small"
              :disabled="demandesEnCours.has(livre.id) || demandesEnvoyees.has(livre.id)"
              @click.stop="demander(livre)"
            >
              {{ demandesEnvoyees.has(livre.id)
                ? 'Demande envoyée'
                : demandesEnCours.has(livre.id)
                  ? 'Envoi en cours…'
                  : 'Demander un emprunt' }}
            </ion-button>
          </ion-label>
        </ion-item>
      </ion-list>
      <ion-text v-if="messageDemande" color="success"><p>{{ messageDemande }}</p></ion-text>
      <ion-text v-if="erreurDemande" color="danger"><p>{{ erreurDemande }}</p></ion-text>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onIonViewWillEnter } from '@ionic/vue';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonText,
  IonSpinner,
  IonButton,
  IonList,
  IonItem,
  IonLabel,
  IonThumbnail,
} from '@ionic/vue';
import { computed, ref } from 'vue';
import {
  chargerCategories,
  chargerExemplairesDisponibles,
  chargerLivres,
} from '@/services/catalogue';
import { demanderEmprunt } from '@/services/emprunts';
import { lireRoleUtilisateur } from '@/services/profil';
import { utilisateurConnecte } from '@/services/auth';
import type {
  Categorie,
  Exemplaire,
  Livre,
  RoleUtilisateur,
} from '@/models/firestore';
import type { QueryDocumentSnapshot } from 'firebase/firestore';

const categories = ref<QueryDocumentSnapshot<Categorie>[]>([]);
const livres = ref<QueryDocumentSnapshot<Livre>[]>([]);
const exemplairesDisponibles = ref<QueryDocumentSnapshot<Exemplaire>[]>([]);
const role = ref<RoleUtilisateur | null>(null);
const chargement = ref(true);
const erreur = ref<string | null>(null);
const demandesEnCours = ref(new Set<string>());
const demandesEnvoyees = ref(new Set<string>());
const messageDemande = ref('');
const erreurDemande = ref('');

const nomsCategories = computed(
  () => new Map(categories.value.map((categorie) => [categorie.id, categorie.data().nom])),
);
const nombresExemplairesDisponibles = computed(() => {
  const nombres = new Map<string, number>();
  for (const exemplaire of exemplairesDisponibles.value) {
    const livreId = exemplaire.data().livreId;
    nombres.set(livreId, (nombres.get(livreId) ?? 0) + 1);
  }
  return nombres;
});

function nomCategorie(categorieId: string): string {
  return nomsCategories.value.get(categorieId) ?? 'Catégorie inconnue';
}

function nombreExemplaires(livreId: string): number {
  return nombresExemplairesDisponibles.value.get(livreId) ?? 0;
}

async function charger(): Promise<void> {
  chargement.value = true;
  erreur.value = null;

  try {
    const uid = utilisateurConnecte.value?.uid;
    if (!uid) throw new Error('Connecte-toi pour consulter le catalogue.');

    const [livresCharges, categoriesChargees, exemplairesCharges, roleCompte] = await Promise.all([
      chargerLivres(),
      chargerCategories(),
      chargerExemplairesDisponibles(),
      lireRoleUtilisateur(uid),
    ]);
    livres.value = livresCharges;
    categories.value = categoriesChargees;
    exemplairesDisponibles.value = exemplairesCharges;
    role.value = roleCompte;
  } catch (cause) {
    erreur.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger le catalogue.';
  } finally {
    chargement.value = false;
  }
}

async function demander(livre: QueryDocumentSnapshot<Livre>): Promise<void> {
  if (demandesEnCours.value.has(livre.id) || demandesEnvoyees.value.has(livre.id)) return;

  demandesEnCours.value = new Set(demandesEnCours.value).add(livre.id);
  messageDemande.value = '';
  erreurDemande.value = '';

  try {
    await demanderEmprunt(livre.id);
    demandesEnvoyees.value = new Set(demandesEnvoyees.value).add(livre.id);
    messageDemande.value = `Demande envoyée pour « ${livre.data().titre} ».`;
    await charger();
  } catch (cause) {
    erreurDemande.value = cause instanceof Error
      ? cause.message
      : 'Impossible d’envoyer la demande.';
  } finally {
    const demandesRestantes = new Set(demandesEnCours.value);
    demandesRestantes.delete(livre.id);
    demandesEnCours.value = demandesRestantes;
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

.couverture-livre {
  width: 92px;
  height: 128px;
  --size: 128px;
}

.couverture-livre img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
