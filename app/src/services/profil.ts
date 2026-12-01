import {
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import type { RoleUtilisateur, Utilisateur } from '@/models/firestore';
import { collectionsFirestore } from './firestoreCollections';

export async function initialiserProfilMembre(uid: string, nom?: string): Promise<void> {
  const referenceProfil = doc(collectionsFirestore.utilisateurs, uid);
  const profil = await getDoc(referenceProfil);

  if (profil.exists()) {
    const role = profil.data().role;
    if (role !== 'membre' && role !== 'bibliothecaire') {
      throw new Error('Le rôle du compte est absent ou invalide dans Firestore.');
    }
    return;
  }

  const nomNormalise = nom?.trim();
  if (!nomNormalise || nomNormalise.length > 60) {
    throw new Error('Un nom d’affichage valide est nécessaire pour créer le profil.');
  }

  await setDoc(referenceProfil, {
    role: 'membre',
    nom: nomNormalise,
    creeLe: serverTimestamp(),
  });
}

export async function lireProfilUtilisateur(uid: string): Promise<Utilisateur | null> {
  const referenceProfil = doc(collectionsFirestore.utilisateurs, uid);
  const profil = await getDoc(referenceProfil);
  return profil.exists() ? profil.data() : null;
}

export async function lireRoleUtilisateur(uid: string): Promise<RoleUtilisateur | null> {
  const profil = await lireProfilUtilisateur(uid);
  return profil?.role ?? null;
}

export async function chargerProfilsUtilisateurs():
Promise<QueryDocumentSnapshot<Utilisateur>[]> {
  const resultat = await getDocs(collectionsFirestore.utilisateurs);
  return resultat.docs;
}

export async function enregistrerNomUtilisateur(uid: string, nom: string): Promise<void> {
  const nomNormalise = nom.trim();
  if (!nomNormalise || nomNormalise.length > 60) {
    throw new Error('Le nom d’affichage doit contenir entre 1 et 60 caractères.');
  }

  await updateDoc(doc(collectionsFirestore.utilisateurs, uid), { nom: nomNormalise });
}
