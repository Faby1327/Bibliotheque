# Fiche 00 — Diagnostic JavaScript

**Durée** : 30 min · **Slides** : deck « Partie 1 — Ionic et Vue », section 1, jusqu'à la slide « Au TP : fiche 00 » · **Dossier** : `exercices/`

## Objectif

Vérifier que vous maîtrisez les outils de JavaScript moderne qu'Ionic et Vue
utilisent partout. Ce n'est pas noté : c'est pour savoir quoi revoir.

## 1. Installer et lancer

```bash
cd exercices
npm run js          # aucune installation nécessaire
```

Les six exercices s'affichent en ✗. C'est normal : les fonctions sont vides.

## 2. Compléter `exercices/js/diagnostic.js`

Ouvrez le fichier. Chaque fonction indique l'outil à utiliser. Relancez
`npm run js` après chaque fonction : le ✗ doit devenir ✓.

| N° | Outil | À retenir |
|---|---|---|
| 1 | Déstructuration `const { nom, prix } = plat` | extraire des propriétés en une ligne |
| 2 | Spread `[...tableau, element]` | créer un nouveau tableau sans modifier l'ancien |
| 3 | `filter` puis `map` | sélectionner, puis transformer |
| 4 | `reduce` | réduire un tableau à une seule valeur |
| 5 | `find`, `?.` et `??` | chercher, puis accéder sans risque à une valeur absente |
| 6 | `async`, `await`, `try/catch` | attendre une réponse réseau et gérer l'échec |

**Contrainte** : aucune boucle `for` ni `while`.

## 3. Petit quiz, sans exécuter le code

Écrivez votre réponse dans `REPONSES-partie1.md`, **puis** vérifiez dans la console du navigateur (F12).

```js
"6000.00" + "1000.00"     // A
"6000.00" * 2             // B
undefined ?? 'Inconnue'   // C
0 || 'aucun'              // D
0 ?? 'aucun'              // E
```

## Questions

- **Q0.1** Donnez vos prédictions pour A à E, puis le résultat réel. Lesquelles étaient fausses ?
- **Q0.2** Pourquoi l'exercice 4 aurait-il donné un résultat faux sans `Number(...)` ? Gardez ce cas en tête : il reviendra.
- **Q0.3** Dans l'exercice 6, que se passerait-il si vous oubliez le mot `await` devant `chargerPlats()` ? Essayez.
