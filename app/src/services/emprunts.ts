import {
  collection,
  deleteField,
  doc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { firebaseAuth, firestore } from './firebase';

export type StatutEmprunt = 'en_attente' | 'refuse' | 'en_cours' | 'retourne';

export interface DemandeEnAttente {
  id: string;
  utilisateurId: string;
  titreLivre: string;
  exemplaireId: string;
}

export interface EmpruntEnCours {
  id: string;
  utilisateurId: string;
  titreLivre: string;
  exemplaireId: string;
}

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

function lireIdentifiant(donnees: DocumentData, champ: string, documentId: string): string {
  return lireTexte(donnees, champ, documentId);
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

  for (const candidat of exemplaires.docs) {
    if (candidat.data().statut !== 'disponible') continue;

    const exemplaireRef = doc(firestore, 'exemplaires', candidat.id);
    const empruntRef = doc(collection(firestore, 'emprunts'));
    const demandeCreee = await runTransaction(firestore, async (transaction) => {
      const exemplaire = await transaction.get(exemplaireRef);
      if (!exemplaire.exists() || exemplaire.data().statut !== 'disponible') {
        return false;
      }

      transaction.update(exemplaireRef, {
        statut: 'demande_en_attente',
        empruntEnAttenteId: empruntRef.id,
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

export async function chargerDemandesEnAttente(): Promise<DemandeEnAttente[]> {
  const [demandesResultat, livresResultat] = await Promise.all([
    getDocs(query(collection(firestore, 'emprunts'), where('statut', '==', 'en_attente'))),
    getDocs(collection(firestore, 'livres')),
  ]);
  const titresLivres = new Map<string, string>();

  for (const document of livresResultat.docs) {
    titresLivres.set(document.id, lireTexte(document.data(), 'titre', document.id));
  }

  return demandesResultat.docs.map((document) => {
    const donnees = document.data();
    const livreId = lireIdentifiant(donnees, 'livreId', document.id);

    return {
      id: document.id,
      utilisateurId: lireIdentifiant(donnees, 'utilisateurId', document.id),
      titreLivre: titresLivres.get(livreId) ?? 'Livre indisponible dans le catalogue',
      exemplaireId: lireIdentifiant(donnees, 'exemplaireId', document.id),
    };
  });
}

export async function accepterDemande(empruntId: string): Promise<void> {
  const empruntRef = doc(firestore, 'emprunts', empruntId);

  await runTransaction(firestore, async (transaction) => {
    const emprunt = await transaction.get(empruntRef);
    if (!emprunt.exists() || emprunt.data().statut !== 'en_attente') {
      throw new Error('Cette demande n’est plus en attente.');
    }

    const donneesEmprunt = emprunt.data();
    const exemplaireId = lireIdentifiant(donneesEmprunt, 'exemplaireId', empruntId);
    const livreId = lireIdentifiant(donneesEmprunt, 'livreId', empruntId);
    const exemplaireRef = doc(firestore, 'exemplaires', exemplaireId);
    const exemplaire = await transaction.get(exemplaireRef);
    const exemplaireData = exemplaire.data();
    const demandeLiee = exemplaireData?.empruntEnAttenteId;
    const ancienneDemande = exemplaire.exists()
      && exemplaireData?.statut === 'disponible'
      && demandeLiee === undefined;

    if (
      !exemplaire.exists()
      || exemplaireData?.livreId !== livreId
      || (!ancienneDemande
        && (exemplaireData?.statut !== 'demande_en_attente' || demandeLiee !== empruntId))
    ) {
      throw new Error('L’exemplaire n’est plus disponible. Refuse cette demande ou vérifie-la.');
    }

    transaction.update(exemplaireRef, {
      statut: 'emprunte',
      empruntEnAttenteId: deleteField(),
    });
    transaction.update(empruntRef, {
      statut: 'en_cours',
      traiteLe: serverTimestamp(),
    });
  });
}

export async function refuserDemande(empruntId: string): Promise<void> {
  const empruntRef = doc(firestore, 'emprunts', empruntId);

  await runTransaction(firestore, async (transaction) => {
    const emprunt = await transaction.get(empruntRef);
    if (!emprunt.exists() || emprunt.data().statut !== 'en_attente') {
      throw new Error('Cette demande n’est plus en attente.');
    }

    const exemplaireId = lireIdentifiant(emprunt.data(), 'exemplaireId', empruntId);
    const exemplaireRef = doc(firestore, 'exemplaires', exemplaireId);
    const exemplaire = await transaction.get(exemplaireRef);
    const exemplaireData = exemplaire.data();

    if (
      exemplaire.exists()
      && exemplaireData?.statut === 'demande_en_attente'
      && exemplaireData?.empruntEnAttenteId === empruntId
    ) {
      transaction.update(exemplaireRef, {
        statut: 'disponible',
        empruntEnAttenteId: deleteField(),
      });
    }

    transaction.update(empruntRef, {
      statut: 'refuse',
      traiteLe: serverTimestamp(),
    });
  });
}

export async function chargerEmpruntsEnCours(): Promise<EmpruntEnCours[]> {
  const [empruntsResultat, livresResultat] = await Promise.all([
    getDocs(query(collection(firestore, 'emprunts'), where('statut', '==', 'en_cours'))),
    getDocs(collection(firestore, 'livres')),
  ]);
  const titresLivres = new Map<string, string>();

  for (const document of livresResultat.docs) {
    titresLivres.set(document.id, lireTexte(document.data(), 'titre', document.id));
  }

  return empruntsResultat.docs.map((document) => {
    const donnees = document.data();
    const livreId = lireIdentifiant(donnees, 'livreId', document.id);

    return {
      id: document.id,
      utilisateurId: lireIdentifiant(donnees, 'utilisateurId', document.id),
      titreLivre: titresLivres.get(livreId) ?? 'Livre indisponible dans le catalogue',
      exemplaireId: lireIdentifiant(donnees, 'exemplaireId', document.id),
    };
  });
}

export async function retournerEmprunt(empruntId: string): Promise<void> {
  const empruntRef = doc(firestore, 'emprunts', empruntId);

  await runTransaction(firestore, async (transaction) => {
    const emprunt = await transaction.get(empruntRef);
    if (!emprunt.exists() || emprunt.data().statut !== 'en_cours') {
      throw new Error('Cet emprunt n’est plus en cours.');
    }

    const donneesEmprunt = emprunt.data();
    const exemplaireId = lireIdentifiant(donneesEmprunt, 'exemplaireId', empruntId);
    const livreId = lireIdentifiant(donneesEmprunt, 'livreId', empruntId);
    const exemplaireRef = doc(firestore, 'exemplaires', exemplaireId);
    const exemplaire = await transaction.get(exemplaireRef);

    if (
      !exemplaire.exists()
      || exemplaire.data().statut !== 'emprunte'
      || exemplaire.data().livreId !== livreId
    ) {
      throw new Error('L’exemplaire ne correspond pas à cet emprunt ou n’est pas emprunté.');
    }

    transaction.update(exemplaireRef, {
      statut: 'disponible',
      empruntEnAttenteId: deleteField(),
    });
    transaction.update(empruntRef, {
      statut: 'retourne',
      dateRetour: serverTimestamp(),
    });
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
