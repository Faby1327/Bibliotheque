import {
  doc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { firebaseAuth, firestore } from './firebase';
import { collectionsFirestore } from './firestoreCollections';
import type { StatutEmprunt } from '@/models/firestore';

const referenceEmprunts = collectionsFirestore.emprunts;
const referenceExemplaires = collectionsFirestore.exemplaires;

export type StatutEmpruntActif = Extract<StatutEmprunt, 'en_attente' | 'en_cours'>;

export async function demanderEmprunt(livreId: string): Promise<void> {
  const utilisateur = firebaseAuth.currentUser;
  if (!utilisateur) {
    throw new Error('Connecte-toi pour demander un emprunt.');
  }

  const empruntsUtilisateur = await getDocs(query(
    referenceEmprunts,
    where('utilisateurId', '==', utilisateur.uid),
  ));
  const demandeActive = empruntsUtilisateur.docs.some((documentEmprunt) => {
    const emprunt = documentEmprunt.data();
    return emprunt.livreId === livreId
      && (emprunt.statut === 'en_attente' || emprunt.statut === 'en_cours');
  });
  if (demandeActive) {
    throw new Error('Tu as déjà une demande ou un emprunt en cours pour ce livre.');
  }

  const exemplaires = await getDocs(query(
    referenceExemplaires,
    where('livreId', '==', livreId),
  ));

  for (const candidat of exemplaires.docs) {
    if (candidat.data().statut !== 'disponible' || candidat.data().empruntId !== null) continue;

    const exemplaireRef = doc(referenceExemplaires, candidat.id);
    const empruntRef = doc(referenceEmprunts);
    const demandeCreee = await runTransaction(firestore, async (transaction) => {
      const exemplaire = await transaction.get(exemplaireRef);
      if (
        !exemplaire.exists()
        || exemplaire.data().statut !== 'disponible'
        || exemplaire.data().empruntId !== null
      ) {
        return false;
      }

      transaction.update(exemplaireRef, {
        statut: 'demande_en_attente',
        empruntId: empruntRef.id,
      });
      transaction.set(empruntRef, {
        utilisateurId: utilisateur.uid,
        livreId,
        exemplaireId: candidat.id,
        statut: 'en_attente',
        creeLe: serverTimestamp(),
      });
      return true;
    });

    if (demandeCreee) return;
  }

  throw new Error('Aucun exemplaire de ce livre n’est actuellement disponible.');
}

export async function chargerEmpruntsParStatut(statut: StatutEmprunt) {
  return getDocs(query(referenceEmprunts, where('statut', '==', statut)))
    .then((resultat) => resultat.docs);
}

export async function chargerDemandesEnAttente() {
  return chargerEmpruntsParStatut('en_attente');
}

export async function accepterDemande(empruntId: string): Promise<void> {
  const empruntRef = doc(referenceEmprunts, empruntId);

  await runTransaction(firestore, async (transaction) => {
    const emprunt = await transaction.get(empruntRef);
    if (!emprunt.exists() || emprunt.data().statut !== 'en_attente') {
      throw new Error('Cette demande n’est plus en attente.');
    }

    const donneesEmprunt = emprunt.data();
    const exemplaireRef = doc(referenceExemplaires, donneesEmprunt.exemplaireId);
    const exemplaire = await transaction.get(exemplaireRef);

    if (
      !exemplaire.exists()
      || exemplaire.data().livreId !== donneesEmprunt.livreId
      || exemplaire.data().statut !== 'demande_en_attente'
      || exemplaire.data().empruntId !== empruntId
    ) {
      throw new Error('La demande et l’exemplaire ne correspondent pas.');
    }

    transaction.update(exemplaireRef, { statut: 'emprunte' });
    transaction.update(empruntRef, {
      statut: 'en_cours',
      traiteLe: serverTimestamp(),
    });
  });
}

export async function refuserDemande(empruntId: string): Promise<void> {
  const empruntRef = doc(referenceEmprunts, empruntId);

  await runTransaction(firestore, async (transaction) => {
    const emprunt = await transaction.get(empruntRef);
    if (!emprunt.exists() || emprunt.data().statut !== 'en_attente') {
      throw new Error('Cette demande n’est plus en attente.');
    }

    const donneesEmprunt = emprunt.data();
    const exemplaireRef = doc(referenceExemplaires, donneesEmprunt.exemplaireId);
    const exemplaire = await transaction.get(exemplaireRef);

    if (
      !exemplaire.exists()
      || exemplaire.data().statut !== 'demande_en_attente'
      || exemplaire.data().empruntId !== empruntId
    ) {
      throw new Error('La demande et l’exemplaire ne correspondent pas.');
    }

    transaction.update(exemplaireRef, {
      statut: 'disponible',
      empruntId: null,
    });
    transaction.update(empruntRef, {
      statut: 'refuse',
      traiteLe: serverTimestamp(),
    });
  });
}

export async function chargerEmpruntsEnCours() {
  return chargerEmpruntsParStatut('en_cours');
}

export async function retournerEmprunt(empruntId: string): Promise<void> {
  const empruntRef = doc(referenceEmprunts, empruntId);

  await runTransaction(firestore, async (transaction) => {
    const emprunt = await transaction.get(empruntRef);
    if (!emprunt.exists() || emprunt.data().statut !== 'en_cours') {
      throw new Error('Cet emprunt n’est plus en cours.');
    }

    const donneesEmprunt = emprunt.data();
    const exemplaireRef = doc(referenceExemplaires, donneesEmprunt.exemplaireId);
    const exemplaire = await transaction.get(exemplaireRef);

    if (
      !exemplaire.exists()
      || exemplaire.data().livreId !== donneesEmprunt.livreId
      || exemplaire.data().statut !== 'emprunte'
      || exemplaire.data().empruntId !== empruntId
    ) {
      throw new Error('L’emprunt et l’exemplaire ne correspondent pas.');
    }

    transaction.update(exemplaireRef, {
      statut: 'disponible',
      empruntId: null,
    });
    transaction.update(empruntRef, {
      statut: 'retourne',
      dateRetour: serverTimestamp(),
    });
  });
}

export async function chargerEmpruntsUtilisateur(uid: string) {
  return getDocs(query(referenceEmprunts, where('utilisateurId', '==', uid)))
    .then((resultat) => resultat.docs);
}

export async function chargerEmpruntsActifsUtilisateur(
  uid: string,
): Promise<Map<string, StatutEmpruntActif>> {
  const emprunts = await chargerEmpruntsUtilisateur(uid);
  const statuts = new Map<string, StatutEmpruntActif>();

  for (const documentEmprunt of emprunts) {
    const emprunt = documentEmprunt.data();
    if (emprunt.statut !== 'en_attente' && emprunt.statut !== 'en_cours') continue;

    const statutExistant = statuts.get(emprunt.livreId);
    if (emprunt.statut === 'en_cours' || !statutExistant) {
      statuts.set(emprunt.livreId, emprunt.statut);
    }
  }

  return statuts;
}
