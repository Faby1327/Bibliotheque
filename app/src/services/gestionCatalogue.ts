import { addDoc, collection, doc, writeBatch } from 'firebase/firestore';
import { firestore } from './firebase';

export async function ajouterCategorie(nom: string): Promise<void> {
  const nomNormalise = nom.trim();
  if (!nomNormalise) {
    throw new Error('Saisis le nom de la catégorie.');
  }

  await addDoc(collection(firestore, 'categories'), { nom: nomNormalise });
}

interface NouveauLivre {
  titre: string;
  auteur: string;
  description: string;
  categorieId: string;
  nombreExemplaires: number;
}

export async function ajouterLivreAvecExemplaires(livre: NouveauLivre): Promise<void> {
  const titre = livre.titre.trim();
  const auteur = livre.auteur.trim();

  if (!titre || !auteur || !livre.description.trim() || !livre.categorieId) {
    throw new Error('Le titre, l’auteur, la description et la catégorie sont obligatoires.');
  }
  if (!Number.isInteger(livre.nombreExemplaires)
    || livre.nombreExemplaires < 1
    || livre.nombreExemplaires > 100) {
    throw new Error('Le nombre d’exemplaires doit être compris entre 1 et 100.');
  }

  const batch = writeBatch(firestore);
  const livreRef = doc(collection(firestore, 'livres'));

  batch.set(livreRef, {
    titre,
    auteur,
    description: livre.description.trim(),
    categorieId: livre.categorieId,
  });

  for (let index = 0; index < livre.nombreExemplaires; index += 1) {
    const exemplaireRef = doc(collection(firestore, 'exemplaires'));
    batch.set(exemplaireRef, {
      livreId: livreRef.id,
      statut: 'disponible',
    });
  }

  await batch.commit();
}
