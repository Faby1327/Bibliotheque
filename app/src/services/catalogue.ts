import {
  getDocs,
  query,
  where,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import type { Categorie, Exemplaire, Livre } from '@/models/firestore';
import { collectionsFirestore } from './firestoreCollections';

export async function chargerCategories(): Promise<QueryDocumentSnapshot<Categorie>[]> {
  const resultat = await getDocs(collectionsFirestore.categories);
  return resultat.docs;
}

export async function chargerLivres(): Promise<QueryDocumentSnapshot<Livre>[]> {
  const resultat = await getDocs(collectionsFirestore.livres);
  return resultat.docs;
}

export async function chargerExemplaires(): Promise<QueryDocumentSnapshot<Exemplaire>[]> {
  const resultat = await getDocs(collectionsFirestore.exemplaires);
  return resultat.docs;
}

export async function chargerExemplairesDisponibles():
Promise<QueryDocumentSnapshot<Exemplaire>[]> {
  const resultat = await getDocs(query(
    collectionsFirestore.exemplaires,
    where('statut', '==', 'disponible'),
  ));
  return resultat.docs;
}
