import type { Timestamp } from 'firebase/firestore';

export type RoleUtilisateur = 'membre' | 'bibliothecaire';
export type StatutExemplaire = 'disponible' | 'demande_en_attente' | 'emprunte';
export type StatutEmprunt = 'en_attente' | 'refuse' | 'en_cours' | 'retourne';

export interface Utilisateur {
  role: RoleUtilisateur;
  creeLe?: Timestamp;
  nom?: string;
}

export interface Categorie {
  nom: string;
  description?: string;
}

export interface Livre {
  titre: string;
  auteur: string;
  description: string;
  categorieId: string;
  couvertureBase64?: string;
}

export interface Exemplaire {
  livreId: string;
  statut: StatutExemplaire;
  empruntId: string | null;
  codeExemplaire: string;
}

export interface Emprunt {
  utilisateurId: string;
  livreId: string;
  exemplaireId: string;
  statut: StatutEmprunt;
  creeLe: Timestamp;
  traiteLe?: Timestamp;
  dateEcheance?: Timestamp;
  dateRetour?: Timestamp;
}
