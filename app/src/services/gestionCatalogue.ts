import { addDoc, doc, writeBatch } from 'firebase/firestore';
import type { Categorie, Exemplaire, Livre } from '@/models/firestore';
import { collectionsFirestore } from './firestoreCollections';
import { firestore } from './firebase';

const TAILLE_MAX_COUVERTURE_BASE64 = 700_000;

export async function ajouterCategorie(nom: string): Promise<void> {
  const nomNormalise = nom.trim();
  if (!nomNormalise) {
    throw new Error('Saisis le nom de la catégorie.');
  }

  const categorie: Categorie = { nom: nomNormalise };
  await addDoc(collectionsFirestore.categories, categorie);
}

export async function ajouterLivreAvecExemplaires(
  livre: Livre,
  nombreExemplaires: number,
): Promise<void> {
  const titre = livre.titre.trim();
  const auteur = livre.auteur.trim();

  if (!titre || !auteur || !livre.description.trim() || !livre.categorieId) {
    throw new Error('Le titre, l’auteur, la description et la catégorie sont obligatoires.');
  }
  if (!Number.isInteger(nombreExemplaires)
    || nombreExemplaires < 1
    || nombreExemplaires > 100) {
    throw new Error('Le nombre d’exemplaires doit être compris entre 1 et 100.');
  }
  if (livre.couvertureBase64 !== undefined
    && (livre.couvertureBase64.length > TAILLE_MAX_COUVERTURE_BASE64
      || !/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(livre.couvertureBase64))) {
      throw new Error('La couverture doit être une image JPG/JPEG, PNG ou WebP de 500 Ko maximum.');
  }

  const batch = writeBatch(firestore);
  const livreRef = doc(collectionsFirestore.livres);

  batch.set(livreRef, {
    titre,
    auteur,
    description: livre.description.trim(),
    categorieId: livre.categorieId,
    ...(livre.couvertureBase64 ? { couvertureBase64: livre.couvertureBase64 } : {}),
  });

  for (let index = 1; index <= nombreExemplaires; index += 1) {
    const exemplaireRef = doc(collectionsFirestore.exemplaires);
    const exemplaire: Exemplaire = {
      livreId: livreRef.id,
      statut: 'disponible',
      empruntId: null,
      codeExemplaire: `EX${String(index).padStart(3, '0')}`,
    };
    batch.set(exemplaireRef, exemplaire);
  }

  await batch.commit();
}
