import { ref } from 'vue';
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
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
  let utilisateur: User;

  if (Capacitor.isNativePlatform()) {
    const resultatNatif = await FirebaseAuthentication.signInWithGoogle();
    const jetonGoogle = resultatNatif.credential?.idToken;
    if (!jetonGoogle) {
      throw new Error('Google n’a pas fourni de jeton pour terminer la connexion.');
    }

    const credential = GoogleAuthProvider.credential(jetonGoogle);
    const resultatFirebase = await signInWithCredential(firebaseAuth, credential);
    utilisateur = resultatFirebase.user;
  } else {
    const fournisseurGoogle = new GoogleAuthProvider();
    const resultat = await signInWithPopup(firebaseAuth, fournisseurGoogle);
    utilisateur = resultat.user;
  }

  utilisateurConnecte.value = utilisateur;
  const nomAffichage = utilisateur.displayName?.trim() || undefined;
  await initialiserProfilMembre(utilisateur.uid, nomAffichage);
  return utilisateur;
}

export async function deconnecter(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Promise.all([
      FirebaseAuthentication.signOut(),
      signOut(firebaseAuth),
    ]);
  } else {
    await signOut(firebaseAuth);
  }
  utilisateurConnecte.value = null;
}