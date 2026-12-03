<template>
  <ion-page>
    <ion-content class="bib-content" :fullscreen="true">
      <div class="hero hero--accueil">
        <div class="marque">
          <ion-icon class="marque-logo" :icon="book" />
          <div class="marque-texte">
            <h1 class="marque-nom">Bibliothèque</h1>
            <p class="marque-slogan">Lire • Découvrir • Apprendre</p>
          </div>
          <button type="button" class="cloche" aria-label="Notifications">
            <ion-icon :icon="notificationsOutline" />
          </button>
        </div>
        <p class="accroche">Une bibliothèque<br /><span>à portée de main</span></p>
      </div>

      <div class="feuille">
        <div class="recherche">
          <label class="recherche-champ">
            <ion-icon :icon="searchOutline" />
            <input v-model="recherche" type="search" placeholder="Rechercher un livre…" aria-label="Rechercher un livre" />
          </label>
          <span class="recherche-filtre" aria-hidden="true"><ion-icon :icon="funnel" /></span>
        </div>

        <div class="section-titre">
          <ion-icon :icon="book" />
          <h2>Catégories</h2>
          <button type="button" class="voir-tout" @click="reinitialiser">
            Voir tout <ion-icon :icon="chevronForward" />
          </button>
        </div>
        <div class="chips">
          <button
            type="button"
            class="chip"
            :class="{ 'chip--actif': categorieActive === null }"
            @click="categorieActive = null"
          >
            <ion-icon :icon="gridOutline" />
            Toutes
          </button>
          <button
            v-for="(categorie, index) in categories"
            :key="categorie.id"
            type="button"
            class="chip"
            :class="{ 'chip--actif': categorieActive === categorie.id }"
            @click="categorieActive = categorie.id"
          >
            <ion-icon :icon="iconesCategories[index % iconesCategories.length]" />
            {{ categorie.data().nom }}
          </button>
        </div>

        <div class="section-titre">
          <ion-icon :icon="star" />
          <h2>Livres disponibles</h2>
          <button type="button" class="voir-tout" @click="reinitialiser">
            Voir tout <ion-icon :icon="chevronForward" />
          </button>
        </div>

        <div v-if="chargement" class="etat">
          <ion-spinner name="crescent" />
          <span>Chargement du catalogue…</span>
        </div>

        <div v-else-if="erreur" class="etat">
          <span class="note--erreur">{{ erreur }}</span>
          <button type="button" class="btn btn--primaire btn--petit" @click="charger">Réessayer</button>
        </div>

        <p v-else-if="livres.length === 0" class="note note--info">
          Aucun livre n’est encore disponible dans le catalogue.
        </p>

        <p v-else-if="livresFiltres.length === 0" class="note note--info">
          Aucun livre ne correspond à votre recherche.
        </p>

        <div v-else class="grille">
          <article v-for="livre in livresFiltres" :key="livre.id" class="tuile">
            <div class="couverture" aria-hidden="true">{{ livre.data().titre }}</div>
            <h3 class="tuile-titre">{{ livre.data().titre }}</h3>
            <p class="tuile-auteur">{{ livre.data().auteur }}</p>
            <p class="tuile-description">{{ livre.data().description }}</p>
            <p class="tuile-dispo" :class="{ 'tuile-dispo--vide': nombreExemplaires(livre.id) === 0 }">
              {{ nombreExemplaires(livre.id) > 0
                ? `${nombreExemplaires(livre.id)} exemplaire(s) disponible(s)`
                : 'Aucun exemplaire disponible' }}
            </p>
            <div class="tuile-pied">
              <span class="pastille">{{ nomCategorie(livre.data().categorieId) }}</span>
              <span class="tuile-icone" aria-hidden="true"><ion-icon :icon="bookOutline" /></span>
            </div>
            <button
              v-if="role === 'membre' && nombreExemplaires(livre.id) > 0"
              type="button"
              class="btn btn--primaire btn--petit btn--bloc"
              :disabled="demandesEnCours.has(livre.id) || demandesEnvoyees.has(livre.id)"
              @click="demander(livre)"
            >
              <ion-icon :icon="sendOutline" />
              {{ demandesEnvoyees.has(livre.id)
                ? 'Demande envoyée'
                : demandesEnCours.has(livre.id)
                  ? 'Envoi en cours…'
                  : 'Demander un emprunt' }}
            </button>
          </article>
        </div>

        <p v-if="messageDemande" class="note note--ok">{{ messageDemande }}</p>
        <p v-if="erreurDemande" class="note note--erreur">{{ erreurDemande }}</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onIonViewWillEnter } from '@ionic/vue';
import { IonPage, IonContent, IonSpinner, IonIcon } from '@ionic/vue';
import {
  book,
  bookOutline,
  chevronForward,
  folderOpen,
  funnel,
  gridOutline,
  createOutline,
  notificationsOutline,
  searchOutline,
  sendOutline,
  star,
} from 'ionicons/icons';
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
const recherche = ref('');
const categorieActive = ref<string | null>(null);
const iconesCategories = [bookOutline, createOutline, folderOpen];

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
const livresFiltres = computed(() => {
  const terme = recherche.value.trim().toLowerCase();
  return livres.value.filter((livre) => {
    const donnees = livre.data();
    const dansCategorie = categorieActive.value === null || donnees.categorieId === categorieActive.value;
    const dansTexte = !terme
      || donnees.titre.toLowerCase().includes(terme)
      || donnees.auteur.toLowerCase().includes(terme);
    return dansCategorie && dansTexte;
  });
});

function nomCategorie(categorieId: string): string {
  return nomsCategories.value.get(categorieId) ?? 'Catégorie inconnue';
}

function nombreExemplaires(livreId: string): number {
  return nombresExemplairesDisponibles.value.get(livreId) ?? 0;
}

function reinitialiser(): void {
  recherche.value = '';
  categorieActive.value = null;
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
