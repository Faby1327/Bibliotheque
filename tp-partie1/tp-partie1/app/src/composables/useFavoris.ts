import { ref, watch } from 'vue';
import { utilisateurConnecte } from '@/services/auth';
import {
  chargerDonneesUtilisateur,
  enregistrerFavorisUtilisateur,
} from '@/services/donneesUtilisateur';

const favoris = ref<number[]>([]);
const chargementFavoris = ref(false);
const sauvegardeFavoris = ref(false);
const erreurFavoris = ref<string | null>(null);

let uidActif: string | null = null;
let generation = 0;

watch(
  utilisateurConnecte,
  async (utilisateur) => {
    const generationCourante = ++generation;
    uidActif = null;
    favoris.value = [];
    erreurFavoris.value = null;

    if (!utilisateur) {
      chargementFavoris.value = false;
      return;
    }

    chargementFavoris.value = true;

    try {
      const donnees = await chargerDonneesUtilisateur(utilisateur.uid);
      if (generationCourante !== generation) return;

      favoris.value = donnees.favoris;
      uidActif = utilisateur.uid;
    } catch (e: unknown) {
      if (generationCourante !== generation) return;
      console.error('Impossible de charger les favoris depuis Firestore.', e);
      erreurFavoris.value = 'Impossible de charger les favoris depuis Firebase.';
    } finally {
      if (generationCourante === generation) {
        chargementFavoris.value = false;
      }
    }
  },
  { immediate: true },
);

export function useFavoris() {
  function estFavori(platId: number): boolean {
    return favoris.value.includes(platId);
  }

  async function basculer(platId: number): Promise<void> {
    if (chargementFavoris.value || sauvegardeFavoris.value || !uidActif) return;

    const uid = uidActif;
    const favorisPrecedents = [...favoris.value];
    if (estFavori(platId)) {
      favoris.value = favoris.value.filter((id) => id !== platId);
    } else {
      favoris.value.push(platId);
    }

    erreurFavoris.value = null;
    sauvegardeFavoris.value = true;

    try {
      await enregistrerFavorisUtilisateur(uid, favoris.value);
    } catch (e: unknown) {
      console.error('Impossible d’enregistrer les favoris dans Firestore.', e);
      erreurFavoris.value = 'Impossible de sauvegarder les favoris. Vérifie ta connexion Internet.';
      if (uidActif === uid) favoris.value = favorisPrecedents;
    } finally {
      sauvegardeFavoris.value = false;
    }
  }

  return {
    favoris,
    estFavori,
    basculer,
    chargementFavoris,
    sauvegardeFavoris,
    erreurFavoris,
  };
}
