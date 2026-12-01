import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { RoleUtilisateur } from '@/models/firestore';
import { collectionsFirestore } from './firestoreCollections';

export async function initialiserProfilMembre(uid: string): Promise<void> {
  const referenceProfil = doc(collectionsFirestore.utilisateurs, uid);
  const profil = await getDoc(referenceProfil);

  if (profil.exists()) {
    const role = profil.data().role;
    if (role !== 'membre' && role !== 'bibliothecaire') {
      throw new Error('Le rôle du compte est absent ou invalide dans Firestore.');
    }
    return;
  }

  await setDoc(referenceProfil, {
    role: 'membre',
    creeLe: serverTimestamp(),
  });
}

export async function lireRoleUtilisateur(uid: string): Promise<RoleUtilisateur | null> {
  const referenceProfil = doc(collectionsFirestore.utilisateurs, uid);
  const profil = await getDoc(referenceProfil);
  if (!profil.exists()) return null;

  const role = profil.data().role;
  if (role === 'membre' || role === 'bibliothecaire') return role;

  throw new Error('Le rôle du compte est absent ou invalide dans Firestore.');
}
