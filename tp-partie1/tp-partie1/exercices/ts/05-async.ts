/*
 * 05 — ASYNCHRONE, unknown ET GARDES DE TYPE
 * Les données qui arrivent du réseau ne sont pas garanties : on les reçoit
 * en « unknown » et on VÉRIFIE avant de les utiliser.
 */
import type { Plat } from './02-interfaces.ts';

// A. Garde de type : renvoie true si x a un id (nombre), un nom (texte) et un prix (texte).
//    Le type de retour  « x is Plat »  dit au compilateur : « si je renvoie true, x est un Plat ».
export function estPlat(x: unknown): x is Plat {
  if (typeof x !== 'object' || x === null) return false;

  if (
    !('id' in x) || typeof x.id !== 'number'
    || !('nom' in x) || typeof x.nom !== 'string'
    || !('prix' in x) || typeof x.prix !== 'string'
    || !('disponible' in x) || typeof x.disponible !== 'boolean'
    || !('categorie' in x)
  ) {
    return false;
  }

  if (x.categorie !== null) {
    if (
      typeof x.categorie !== 'object'
      || !('id' in x.categorie) || typeof x.categorie.id !== 'number'
      || !('nom' in x.categorie) || typeof x.categorie.nom !== 'string'
    ) {
      return false;
    }
  }

  return !('description' in x) || typeof x.description === 'string';
}

// B. Dans un catch, l'erreur est de type unknown. Renvoyez son message si c'est une Error,
//    sinon 'Erreur inconnue'.
export function messageErreur(e: unknown): string {
  return e instanceof Error ? e.message : 'Erreur inconnue';
}

// C. source() renvoie des données non vérifiées.
//    Renvoyez uniquement les éléments qui sont de vrais plats,
//    ou [] si source() ne renvoie pas un tableau.
export async function chargerPlats(source: () => Promise<unknown>): Promise<Plat[]> {
  const donnees = await source();

  if (!Array.isArray(donnees)) {
    return [];
  }

  return donnees.filter(estPlat);
}
