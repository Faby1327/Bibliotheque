import { doc, getDoc } from 'firebase/firestore';
import { firestore } from './firebase';

export type RoleUtilisateur = 'membre' | 'bibliothecaire';

export async function lireRoleUtilisateur(uid: string): Promise<RoleUtilisateur | null> {
  const profil = await getDoc(doc(firestore, 'utilisateurs', uid));
  if (!profil.exists()) return null;

  const role = profil.data().role;
  if (role === 'membre' || role === 'bibliothecaire') return role;

  throw new Error('Le rôle du compte est absent ou invalide dans Firestore.');
}
