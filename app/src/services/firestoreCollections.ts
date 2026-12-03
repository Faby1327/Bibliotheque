import {
  Timestamp,
  collection,
  type DocumentData,
  type FirestoreDataConverter,
  type PartialWithFieldValue,
  type QueryDocumentSnapshot,
  type SetOptions,
  type WithFieldValue,
} from 'firebase/firestore';
import type {
  Categorie,
  Emprunt,
  Exemplaire,
  Livre,
  RoleUtilisateur,
  StatutEmprunt,
  StatutExemplaire,
  Utilisateur,
} from '@/models/firestore';
import { firestore } from './firebase';

function estObjet(donnees: DocumentData): boolean {
  return donnees !== null && typeof donnees === 'object' && !Array.isArray(donnees);
}

function aLesChamps(
  donnees: DocumentData,
  requis: string[],
  autorises: string[] = requis,
): boolean {
  return requis.every((champ) => champ in donnees)
    && Object.keys(donnees).every((champ) => autorises.includes(champ));
}

function estTexte(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function estNomUtilisateur(value: unknown): value is string {
  return estTexte(value) && value.length <= 60;
}

function estRoleUtilisateur(value: unknown): value is RoleUtilisateur {
  return value === 'membre' || value === 'bibliothecaire';
}

function estStatutExemplaire(value: unknown): value is StatutExemplaire {
  return value === 'disponible'
    || value === 'demande_en_attente'
    || value === 'emprunte';
}

function estStatutEmprunt(value: unknown): value is StatutEmprunt {
  return value === 'en_attente'
    || value === 'refuse'
    || value === 'en_cours'
    || value === 'retourne';
}

function estCodeExemplaire(value: unknown): value is string {
  return typeof value === 'string' && /^EX\d{3}$/.test(value);
}

function estDate(value: unknown): boolean {
  return value instanceof Timestamp;
}

function estUtilisateur(donnees: DocumentData): donnees is Utilisateur {
  return estObjet(donnees)
    && aLesChamps(donnees, ['role'], ['role', 'creeLe', 'nom'])
    && estRoleUtilisateur(donnees.role)
    && (!('creeLe' in donnees) || estDate(donnees.creeLe))
    && (
      (donnees.role === 'membre' && 'nom' in donnees && estNomUtilisateur(donnees.nom))
      || (
        donnees.role === 'bibliothecaire'
        && (!('nom' in donnees) || estNomUtilisateur(donnees.nom))
      )
    );
}

function estCategorie(donnees: DocumentData): donnees is Categorie {
  return estObjet(donnees)
    && aLesChamps(donnees, ['nom'], ['nom', 'description'])
    && estTexte(donnees.nom)
    && (!('description' in donnees) || typeof donnees.description === 'string');
}

function estCouvertureBase64(value: unknown): value is string {
  return typeof value === 'string'
    && value.length <= 700_000
    && /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

function estLivre(donnees: DocumentData): donnees is Livre {
  return estObjet(donnees)
    && aLesChamps(
      donnees,
      ['titre', 'auteur', 'description', 'categorieId'],
      ['titre', 'auteur', 'description', 'categorieId', 'couvertureBase64'],
    )
    && estTexte(donnees.titre)
    && estTexte(donnees.auteur)
    && estTexte(donnees.description)
    && estTexte(donnees.categorieId)
    && (!('couvertureBase64' in donnees) || estCouvertureBase64(donnees.couvertureBase64));
}

function estExemplaire(donnees: DocumentData): donnees is Exemplaire {
  if (
    !estObjet(donnees)
    || !aLesChamps(donnees, ['livreId', 'statut', 'empruntId', 'codeExemplaire'])
    || !estTexte(donnees.livreId)
    || !estStatutExemplaire(donnees.statut)
    || !estCodeExemplaire(donnees.codeExemplaire)
  ) {
    return false;
  }

  if (donnees.statut === 'disponible') return donnees.empruntId === null;
  return estTexte(donnees.empruntId);
}

function estEmprunt(donnees: DocumentData): donnees is Emprunt {
  if (
    !estObjet(donnees)
    || !aLesChamps(
      donnees,
      ['utilisateurId', 'livreId', 'exemplaireId', 'statut', 'creeLe'],
      [
        'utilisateurId',
        'livreId',
        'exemplaireId',
        'statut',
        'creeLe',
        'traiteLe',
        'dateEcheance',
        'dateRetour',
      ],
    )
    || !estTexte(donnees.utilisateurId)
    || !estTexte(donnees.livreId)
    || !estTexte(donnees.exemplaireId)
    || !estStatutEmprunt(donnees.statut)
    || !estDate(donnees.creeLe)
  ) {
    return false;
  }

  if ('traiteLe' in donnees && !estDate(donnees.traiteLe)) return false;
  if ('dateEcheance' in donnees && !estDate(donnees.dateEcheance)) return false;
  if ('dateRetour' in donnees && !estDate(donnees.dateRetour)) return false;

  if (donnees.statut === 'en_attente') return !('traiteLe' in donnees);
  if (donnees.statut === 'retourne') {
    return estDate(donnees.traiteLe) && estDate(donnees.dateRetour);
  }
  return estDate(donnees.traiteLe) && !('dateRetour' in donnees);
}

function creerConvertisseur<T extends DocumentData>(
  nomCollection: string,
  valider: (donnees: DocumentData) => donnees is T,
): FirestoreDataConverter<T, DocumentData> {
  function toFirestore(model: WithFieldValue<T>): WithFieldValue<DocumentData>;
  function toFirestore(
    model: PartialWithFieldValue<T>,
    options: SetOptions,
  ): PartialWithFieldValue<DocumentData>;
  function toFirestore(
    model: WithFieldValue<T> | PartialWithFieldValue<T>,
    _options?: SetOptions,
  ): WithFieldValue<DocumentData> | PartialWithFieldValue<DocumentData> {
    return model;
  }

  return {
    toFirestore,
    fromFirestore(snapshot: QueryDocumentSnapshot<DocumentData>, options): T {
      const donnees = snapshot.data(options);
      if (!valider(donnees)) {
        throw new Error(`Le document ${snapshot.ref.path} ne respecte pas le schéma ${nomCollection}.`);
      }
      return donnees;
    },
  };
}

export const collectionsFirestore = {
  utilisateurs: collection(firestore, 'utilisateurs')
    .withConverter(creerConvertisseur('utilisateurs', estUtilisateur)),
  categories: collection(firestore, 'categories')
    .withConverter(creerConvertisseur('categories', estCategorie)),
  livres: collection(firestore, 'livres')
    .withConverter(creerConvertisseur('livres', estLivre)),
  exemplaires: collection(firestore, 'exemplaires')
    .withConverter(creerConvertisseur('exemplaires', estExemplaire)),
  emprunts: collection(firestore, 'emprunts')
    .withConverter(creerConvertisseur('emprunts', estEmprunt)),
};
