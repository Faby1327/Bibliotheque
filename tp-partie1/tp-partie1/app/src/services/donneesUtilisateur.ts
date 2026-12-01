import {
  doc,
  runTransaction,
  updateDoc,
} from 'firebase/firestore';
import { firestore } from '@/services/firebase';

export interface LignePanierEnregistree {
  platId: number;
  quantite: number;
}

export interface DonneesUtilisateur {
  panier: LignePanierEnregistree[];
  favoris: number[];
}

function estObjet(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function estPanierEnregistre(value: unknown): value is LignePanierEnregistree[] {
  return Array.isArray(value) && value.every((ligne) =>
    estObjet(ligne)
    && typeof ligne.platId === 'number'
    && Number.isInteger(ligne.platId)
    && ligne.platId > 0
    && Number.isInteger(ligne.quantite)
    && typeof ligne.quantite === 'number'
    && ligne.quantite > 0
  );
}

function estListeFavoris(value: unknown): value is number[] {
  return Array.isArray(value)
    && value.every((id) => typeof id === 'number' && Number.isInteger(id) && id > 0)
    && new Set(value).size === value.length;
}

function lireDonnees(value: unknown): DonneesUtilisateur {
  if (
    !estObjet(value)
    || !estPanierEnregistre(value.panier)
    || !estListeFavoris(value.favoris)
  ) {
    throw new Error('Les données du compte dans Firestore sont invalides.');
  }

  return { panier: value.panier, favoris: value.favoris };
}

function referenceUtilisateur(uid: string) {
  if (!uid) throw new Error("Impossible d'accéder aux données sans identifiant utilisateur.");
  return doc(firestore, 'utilisateurs', uid);
}

export async function chargerDonneesUtilisateur(uid: string): Promise<DonneesUtilisateur> {
  const reference = referenceUtilisateur(uid);

  return runTransaction(firestore, async (transaction) => {
    const snapshot = await transaction.get(reference);

    if (!snapshot.exists()) {
      const donneesVides: DonneesUtilisateur = { panier: [], favoris: [] };
      transaction.set(reference, donneesVides);
      return donneesVides;
    }

    return lireDonnees(snapshot.data());
  });
}

export async function enregistrerPanierUtilisateur(
  uid: string,
  panier: LignePanierEnregistree[],
): Promise<void> {
  if (!estPanierEnregistre(panier)) {
    throw new Error('Le panier contient des données invalides.');
  }

  await updateDoc(referenceUtilisateur(uid), { panier });
}

export async function enregistrerFavorisUtilisateur(
  uid: string,
  favoris: number[],
): Promise<void> {
  if (!estListeFavoris(favoris)) {
    throw new Error('La liste des favoris contient des données invalides.');
  }

  await updateDoc(referenceUtilisateur(uid), { favoris });
}
