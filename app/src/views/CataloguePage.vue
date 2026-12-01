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
        <ion-item v-for="livre in livres" :key="livre.id">
          <ion-label>
            <h2>{{ livre.titre }}</h2>
            <p>{{ livre.auteur }} · {{ livre.categorieNom }}</p>
            <p>{{ livre.description }}</p>
            <p>
              {{ livre.exemplairesDisponibles > 0
                ? `${livre.exemplairesDisponibles} exemplaire(s) disponible(s)`
                : 'Aucun exemplaire disponible' }}
            </p>
            <ion-button
              v-if="role === 'membre' && livre.exemplairesDisponibles > 0"
              size="small"
              :disabled="demandesEnCours.has(livre.id) || demandesEnvoyees.has(livre.id)"
              @click="demander(livre)"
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
} from '@ionic/vue';
import { ref } from 'vue';
import { chargerCatalogue, type LivreCatalogue } from '@/services/catalogue';
import { demanderEmprunt } from '@/services/emprunts';
import { lireRoleUtilisateur, type RoleUtilisateur } from '@/services/profil';
import { utilisateurConnecte } from '@/services/auth';

const livres = ref<LivreCatalogue[]>([]);
const role = ref<RoleUtilisateur | null>(null);
const chargement = ref(true);
const erreur = ref<string | null>(null);
const demandesEnCours = ref(new Set<string>());
const demandesEnvoyees = ref(new Set<string>());
const messageDemande = ref('');
const erreurDemande = ref('');

async function charger(): Promise<void> {
  chargement.value = true;
  erreur.value = null;

  try {
    const uid = utilisateurConnecte.value?.uid;
    if (!uid) throw new Error('Connecte-toi pour consulter le catalogue.');

    const [catalogue, roleCompte] = await Promise.all([
      chargerCatalogue(),
      lireRoleUtilisateur(uid),
    ]);
    livres.value = catalogue;
    role.value = roleCompte;
  } catch (cause) {
    erreur.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger le catalogue.';
  } finally {
    chargement.value = false;
  }
}

async function demander(livre: LivreCatalogue): Promise<void> {
  if (demandesEnCours.value.has(livre.id) || demandesEnvoyees.value.has(livre.id)) return;

  demandesEnCours.value = new Set(demandesEnCours.value).add(livre.id);
  messageDemande.value = '';
  erreurDemande.value = '';

  try {
    await demanderEmprunt(livre.id);
    demandesEnvoyees.value = new Set(demandesEnvoyees.value).add(livre.id);
    messageDemande.value = `Demande envoyée pour « ${livre.titre} ».`;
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
</style>
