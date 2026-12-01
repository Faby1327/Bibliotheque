import {
  collection,
  getDocs,
  query,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { firestore } from './firebase';

export interface CategorieCatalogue {
  id: string;
  nom: string;
}

interface Livre {
  id: string;
  titre: string;
  auteur: string;
  description: string;
  categorieId: string;
}

export interface LivreCatalogue extends Livre {
  categorieNom: string;
  exemplairesDisponibles: number;
}

function lireChaine(
  donnees: DocumentData,
  champ: string,
  collectionNom: string,
  documentId: string,
): string {
  const valeur = donnees[champ];
  if (typeof valeur !== 'string' || valeur.trim() === '') {
    throw new Error(`Champ "${champ}" invalide dans ${collectionNom}/${documentId}.`);
  }
  return valeur;
}

function lireCategorie(document: QueryDocumentSnapshot): CategorieCatalogue {
  const donnees = document.data();
  return {
    id: document.id,
    nom: lireChaine(donnees, 'nom', 'categories', document.id),
  };
}

function lireLivre(document: QueryDocumentSnapshot): Livre {
  const donnees = document.data();
  return {
    id: document.id,
    titre: lireChaine(donnees, 'titre', 'livres', document.id),
    auteur: lireChaine(donnees, 'auteur', 'livres', document.id),
    description: lireChaine(donnees, 'description', 'livres', document.id),
    categorieId: lireChaine(donnees, 'categorieId', 'livres', document.id),
  };
}

export async function chargerCategories(): Promise<CategorieCatalogue[]> {
  const resultat = await getDocs(collection(firestore, 'categories'));
  return resultat.docs.map(lireCategorie);
}

export async function chargerCatalogue(): Promise<LivreCatalogue[]> {
  const [categories, livresResultat, exemplairesDisponiblesResultat] = await Promise.all([
    chargerCategories(),
    getDocs(collection(firestore, 'livres')),
    getDocs(query(collection(firestore, 'exemplaires'), where('statut', '==', 'disponible'))),
  ]);

  const livres = livresResultat.docs.map(lireLivre);
  const nomsCategories = new Map(categories.map((categorie) => [categorie.id, categorie.nom]));
  const nombresExemplaires = new Map<string, number>();

  for (const document of exemplairesDisponiblesResultat.docs) {
    const livreId = lireChaine(document.data(), 'livreId', 'exemplaires', document.id);
    nombresExemplaires.set(livreId, (nombresExemplaires.get(livreId) ?? 0) + 1);
  }

  return livres.map((livre) => ({
    ...livre,
    categorieNom: nomsCategories.get(livre.categorieId) ?? 'Catégorie inconnue',
    exemplairesDisponibles: nombresExemplaires.get(livre.id) ?? 0,
  }));
}
