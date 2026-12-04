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
        </div>
        <p class="accroche">Une bibliothèque<br /><span>à portée de main</span></p>
      </div>

      <div class="feuille">
        <div class="recherche">
          <label class="recherche-champ">
            <ion-icon :icon="searchOutline" />
            <input
              v-model="recherche"
              type="search"
              placeholder="Rechercher un livre…"
              aria-label="Rechercher un livre"
            />
          </label>
          <button
            type="button"
            class="recherche-filtre"
            aria-label="Effacer les filtres"
            :disabled="!recherche && categorieActive === null"
            @click="reinitialiser"
          >
            <ion-icon :icon="recherche || categorieActive ? closeOutline : funnel" />
          </button>
        </div>

        <div class="section-titre">
          <ion-icon :icon="book" />
          <h2>Catégories</h2>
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
            v-for="categorie in categories"
            :key="categorie.id"
            type="button"
            class="chip"
            :class="{ 'chip--actif': categorieActive === categorie.id }"
            @click="categorieActive = categorie.id"
          >
            <ion-icon :icon="folderOpen" />
            {{ categorie.data().nom }}
          </button>
        </div>

        <div class="section-titre">
          <ion-icon :icon="star" />
          <h2>Livres</h2>
        </div>

        <div v-if="chargement" class="etat">
          <ion-spinner name="crescent" />
          <span>Chargement du catalogue…</span>
        </div>
        <div v-else-if="erreur" class="etat">
          <span class="note--erreur">{{ erreur }}</span>
          <button type="button" class="btn btn--primaire btn--petit" @click="charger">
            Réessayer
          </button>
        </div>
        <p v-else-if="livres.length === 0" class="note note--info">
          Aucun livre n’est encore disponible dans le catalogue.
        </p>
        <p v-else-if="livresFiltres.length === 0" class="note note--info">
          Aucun livre ne correspond à vos filtres.
        </p>

        <div v-else class="grille">
          <article v-for="livre in livresFiltres" :key="livre.id" class="tuile">
            <button
              type="button"
              class="tuile-detail"
              :aria-label="`Voir le détail de ${livre.data().titre}`"
              @click="ouvrirDetail(livre.id, $event)"
            >
              <div v-if="livre.data().couvertureBase64" class="couverture">
                <img
                  :src="livre.data().couvertureBase64"
                  :alt="`Couverture de ${livre.data().titre}`"
                />
              </div>
              <div v-else class="couverture" aria-hidden="true">{{ livre.data().titre }}</div>
              <h3 class="tuile-titre">{{ livre.data().titre }}</h3>
              <p class="tuile-auteur">{{ livre.data().auteur }}</p>
              <p
                class="tuile-dispo"
                :class="{ 'tuile-dispo--vide': nombreExemplaires(livre.id) === 0 }"
              >
                {{ nombreExemplaires(livre.id) > 0
                  ? `${nombreExemplaires(livre.id)} exemplaire(s) disponible(s)`
                  : 'Aucun exemplaire disponible' }}
              </p>
              <span class="tuile-pied">
                <span class="pastille">{{ nomCategorie(livre.data().categorieId) }}</span>
                <span class="tuile-icone" aria-hidden="true">
                  <ion-icon :icon="bookOutline" />
                </span>
              </span>
            </button>
            <button
              v-if="role === 'membre' && nombreExemplaires(livre.id) > 0"
              type="button"
              class="btn btn--primaire btn--petit btn--bloc"
              :disabled="demandesEnCours.has(livre.id) || empruntsActifs.has(livre.id)"
              @click="demander(livre)"
            >
              <ion-icon :icon="sendOutline" />
              {{ empruntsActifs.get(livre.id) === 'en_cours'
                ? 'Emprunt en cours'
                : empruntsActifs.has(livre.id)
                  ? 'Demande en attente'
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
import { onIonViewWillEnter, IonPage, IonContent, IonSpinner, IonIcon } from '@ionic/vue';
import {
  book,
  bookOutline,
  closeOutline,
  folderOpen,
  funnel,
  gridOutline,
  searchOutline,
  sendOutline,
  star,
} from 'ionicons/icons';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  chargerCategories,
  chargerExemplairesDisponibles,
  chargerLivres,
} from '@/services/catalogue';
import {
  chargerEmpruntsActifsUtilisateur,
  demanderEmprunt,
} from '@/services/emprunts';
import { lireRoleUtilisateur } from '@/services/profil';
import { utilisateurConnecte } from '@/services/auth';
import type {
  Categorie,
  Exemplaire,
  Livre,
  RoleUtilisateur,
} from '@/models/firestore';
import type { QueryDocumentSnapshot } from 'firebase/firestore';

const router = useRouter();
const categories = ref<QueryDocumentSnapshot<Categorie>[]>([]);
const livres = ref<QueryDocumentSnapshot<Livre>[]>([]);
const exemplairesDisponibles = ref<QueryDocumentSnapshot<Exemplaire>[]>([]);
const role = ref<RoleUtilisateur | null>(null);
const chargement = ref(true);
const erreur = ref<string | null>(null);
const demandesEnCours = ref(new Set<string>());
const empruntsActifs = ref(new Map<string, 'en_attente' | 'en_cours'>());
const messageDemande = ref('');
const erreurDemande = ref('');
const recherche = ref('');
const categorieActive = ref<string | null>(null);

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
  const terme = recherche.value.trim().toLocaleLowerCase();
  return livres.value.filter((livre) => {
    const donnees = livre.data();
    const correspondCategorie = categorieActive.value === null
      || donnees.categorieId === categorieActive.value;
    const correspondTexte = !terme
      || donnees.titre.toLocaleLowerCase().includes(terme)
      || donnees.auteur.toLocaleLowerCase().includes(terme);
    return correspondCategorie && correspondTexte;
  });
});

function nomCategorie(categorieId: string): string {
  return nomsCategories.value.get(categorieId) ?? 'Catégorie inconnue';
}

function nombreExemplaires(livreId: string): number {
  return nombresExemplairesDisponibles.value.get(livreId) ?? 0;
}

function ouvrirDetail(livreId: string, event: MouseEvent): void {
  if (event.currentTarget instanceof HTMLButtonElement) {
    event.currentTarget.blur();
  }
  void router.push(`/tabs/livres/${livreId}`);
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

    const [livresCharges, categoriesChargees, exemplairesCharges, roleCompte, empruntsCharges] =
      await Promise.all([
        chargerLivres(),
        chargerCategories(),
        chargerExemplairesDisponibles(),
        lireRoleUtilisateur(uid),
        chargerEmpruntsActifsUtilisateur(uid),
      ]);
    livres.value = livresCharges;
    categories.value = categoriesChargees;
    exemplairesDisponibles.value = exemplairesCharges;
    role.value = roleCompte;
    empruntsActifs.value = empruntsCharges;
  } catch (cause) {
    erreur.value = cause instanceof Error
      ? cause.message
      : 'Impossible de charger le catalogue.';
  } finally {
    chargement.value = false;
  }
}

async function demander(livre: QueryDocumentSnapshot<Livre>): Promise<void> {
  if (demandesEnCours.value.has(livre.id) || empruntsActifs.value.has(livre.id)) return;

  demandesEnCours.value = new Set(demandesEnCours.value).add(livre.id);
  messageDemande.value = '';
  erreurDemande.value = '';

  try {
    await demanderEmprunt(livre.id);
    empruntsActifs.value = new Map(empruntsActifs.value).set(livre.id, 'en_attente');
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
.tuile-detail {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
}

.tuile-detail:focus-visible {
  border-radius: 12px;
  outline: 3px solid var(--violet-500);
  outline-offset: 3px;
}

.tuile .couverture img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
