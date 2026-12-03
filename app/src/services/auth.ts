import { ref } from 'vue';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { firebaseAuth } from './firebase';
import { initialiserProfilMembre } from './profil';

export const utilisateurConnecte = ref<User | null>(firebaseAuth.currentUser);
export const erreurInitialisationAuth = ref<string | null>(null);

let resoudreInitialisation!: () => void;
let initialisationTerminee = false;

export const authInitialisee = new Promise<void>((resolve) => {
  resoudreInitialisation = resolve;
});

function terminerInitialisation(): void {
  if (initialisationTerminee) return;
  initialisationTerminee = true;
  resoudreInitialisation();
}

onAuthStateChanged(
  firebaseAuth,
  (utilisateur) => {
    utilisateurConnecte.value = utilisateur;
    erreurInitialisationAuth.value = null;
    terminerInitialisation();
  },
  (erreur: Error) => {
    erreurInitialisationAuth.value = erreur.message;
    terminerInitialisation();
  },
);

export async function inscrire(email: string, motDePasse: string, nom: string): Promise<User> {
  const nomNormalise = nom.trim();
  if (!nomNormalise || nomNormalise.length > 60) {
    throw new Error('Le nom d’affichage doit contenir entre 1 et 60 caractères.');
  }

  const resultat = await createUserWithEmailAndPassword(firebaseAuth, email, motDePasse);
  utilisateurConnecte.value = resultat.user;
  await initialiserProfilMembre(resultat.user.uid, nomNormalise);
  return resultat.user;
}

export async function connecter(email: string, motDePasse: string): Promise<User> {
  const resultat = await signInWithEmailAndPassword(firebaseAuth, email, motDePasse);
  utilisateurConnecte.value = resultat.user;
  await initialiserProfilMembre(resultat.user.uid);
  return resultat.user;
}

export async function connecterAvecGoogle(): Promise<User> {
  const fournisseurGoogle = new GoogleAuthProvider();
  const resultat = await signInWithPopup(firebaseAuth, fournisseurGoogle);
  utilisateurConnecte.value = resultat.user;

  const nomAffichage = resultat.user.displayName?.trim() || undefined;
  await initialiserProfilMembre(resultat.user.uid, nomAffichage);
  return resultat.user;
}

export async function deconnecter(): Promise<void> {
  await signOut(firebaseAuth);
  utilisateurConnecte.value = null;
}