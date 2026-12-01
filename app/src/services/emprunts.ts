import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { firebaseAuth, firestore } from './firebase';

export type StatutEmprunt = 'en_attente' | 'refuse' | 'en_cours' | 'retourne';

export interface EmpruntUtilisateur {
  id: string;
  livreId: string;
  titreLivre: string;
  statut: StatutEmprunt;
}

function lireTexte(donnees: DocumentData, champ: string, documentId: string): string {
  const valeur = donnees[champ];
  if (typeof valeur !== 'string' || valeur.trim() === '') {
    throw new Error(`Le champ "${champ}" est invalide dans le document ${documentId}.`);
  }
  return valeur;
}

function lireStatutEmprunt(valeur: unknown, documentId: string): StatutEmprunt {
  if (
    valeur === 'en_attente'
    || valeur === 'refuse'
    || valeur === 'en_cours'
    || valeur === 'retourne'
  ) {
    return valeur;
  }
  throw new Error(`Le statut est invalide dans emprunts/${documentId}.`);
}

export async function demanderEmprunt(livreId: string): Promise<void> {
  const utilisateur = firebaseAuth.currentUser;
  if (!utilisateur) {
    throw new Error('Connecte-toi pour demander un emprunt.');
  }

  const demandesUtilisateur = await getDocs(query(
    collection(firestore, 'emprunts'),
    where('utilisateurId', '==', utilisateur.uid),
  ));
  const demandeActive = demandesUtilisateur.docs.some((document) => {
    const donnees = document.data();
    return donnees.livreId === livreId
      && (donnees.statut === 'en_attente' || donnees.statut === 'en_cours');
  });
  if (demandeActive) {
    throw new Error('Tu as déjà une demande ou un emprunt en cours pour ce livre.');
  }

  const exemplaires = await getDocs(query(
    collection(firestore, 'exemplaires'),
    where('livreId', '==', livreId),
  ));
  const exemplaireDisponible = exemplaires.docs.find(
    (document) => document.data().statut === 'disponible',
  );
  if (!exemplaireDisponible) {
    throw new Error('Aucun exemplaire de ce livre n’est actuellement disponible.');
  }

  await addDoc(collection(firestore, 'emprunts'), {
    utilisateurId: utilisateur.uid,
    livreId,
    exemplaireId: exemplaireDisponible.id,
    statut: 'en_attente',
    creeLe: serverTimestamp(),
  });
}

export async function chargerEmpruntsUtilisateur(uid: string): Promise<EmpruntUtilisateur[]> {
  const [empruntsResultat, livresResultat] = await Promise.all([
    getDocs(query(collection(firestore, 'emprunts'), where('utilisateurId', '==', uid))),
    getDocs(collection(firestore, 'livres')),
  ]);
  const titresLivres = new Map<string, string>();

  for (const document of livresResultat.docs) {
    titresLivres.set(document.id, lireTexte(document.data(), 'titre', document.id));
  }

  return empruntsResultat.docs.map((document) => {
    const donnees = document.data();
    const livreId = lireTexte(donnees, 'livreId', document.id);

    return {
      id: document.id,
      livreId,
      titreLivre: titresLivres.get(livreId) ?? 'Livre indisponible dans le catalogue',
      statut: lireStatutEmprunt(donnees.statut, document.id),
    };
  });
}
