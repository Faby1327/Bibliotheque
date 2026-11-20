# Fiche 06 — Mini-cours TypeScript

**Durée** : 1 h 30 · **Slides** : deck « Partie 2 — De JavaScript à TypeScript », section 4, jusqu'à la slide « Au TP : fiche 06 » · **Dossier** : `exercices/ts/`

## Objectif

Apprendre les notions de TypeScript nécessaires à la migration, sur des exercices
isolés, avant de toucher à l'application.

## Comment travailler

```bash
cd exercices
npm run ts:types     # vérifie les types : liste les erreurs à corriger
npm run ts           # vérifie les types PUIS exécute les tests
```

TypeScript n'exécute rien : il **lit** votre code et signale les incohérences.
Dans VS Code, les erreurs sont soulignées en rouge **pendant que vous tapez** :
survolez-les pour lire le message.

**Règles du jeu** : interdit d'utiliser `any`, `@ts-ignore`, ou de supprimer une
annotation pour faire taire le compilateur. Il faut le **convaincre**, pas le faire taire.

## Les exercices, dans l'ordre

| Fichier | Notions | Slide |
|---|---|---|
| `01-types.ts` | `string`, `number`, `boolean`, tableaux, inférence, paramètres typés | types de base |
| `02-interfaces.ts` | `interface`, propriété facultative `?`, `| null`, type union de chaînes | interfaces |
| `03-fonctions.ts` | paramètres par défaut et facultatifs, type de retour, `typeof` | fonctions |
| `04-generiques.ts` | `<T>`, contrainte `extends`, classe générique, `private` | génériques |
| `05-async.ts` | `Promise<T>`, `unknown`, garde de type `x is T`, `instanceof` | asynchrone |

Les fichiers dépendent les uns des autres : `03` utilise l'interface `Plat`
écrite en `02`. Faites-les dans l'ordre.

## Conseils

- Lisez le message d'erreur **en entier**. « Type 'string' is not assignable to type
  'number' » dit exactement ce qui ne va pas, et où.
- Survolez une variable pour voir le type que TypeScript a déduit (**inférence**) :
  on n'annote pas tout, seulement les frontières (paramètres, retours, données externes).
- `npm run ts` doit afficher **10 / 10**.

## Questions

- **Q6.1** Dans `02-interfaces.ts`, retirez un `case` du `switch` de `libelleStatut`. Quel message obtenez-vous, et pourquoi est-ce utile quand on ajoute un nouveau statut ?
- **Q6.2** Dans `04-generiques.ts`, quelle différence concrète entre `premier(liste: any[]): any` et `premier<T>(liste: T[]): T | undefined` ? Survolez le résultat de `premier([3, 4])` dans les deux versions.
- **Q6.3** Pourquoi les données du réseau sont-elles typées `unknown` et non directement `Plat[]` dans `05-async.ts` ? Qu'apporte la garde de type ?
