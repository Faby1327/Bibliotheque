# Réponses — TP Gargote Mobile, partie 2 : de JavaScript à TypeScript

Nom et prénom :HERITIANA Liantsoa Fabrice
Groupe : B

Répondez en quelques phrases, avec vos mots. Quand une question demande ce que
vous avez observé, décrivez ce que vous avez réellement vu à l'écran ou dans la console.

## Fiche 07 — Migration

Nombre d'erreurs signalées au premier `npm run typecheck` : 69

| Incident | En TypeScript, détecté à l'écriture ? | Message du compilateur |
|---|---|---|
| 1. Prix additionnés | Oui | `Argument of type 'string' is not assignable to parameter of type 'number'` |
| 2. Faute de frappe | Oui | `Property 'disponnible' does not exist on type ... Did you mean 'disponible'?` |
| 3. API renommée | Oui | `Property 'nom' does not exist on type ...` |
| 4. Mauvais argument | Oui | `Argument of type 'number' is not assignable to parameter of type 'Plat'` |
| 5. await oublié | Oui | `Type 'Promise<Plat[]>' is not assignable to type 'Plat[]'` |

- Q7.1 : Le premier diagnostic a signalé 69 erreurs. La famille la plus fréquente concernait les tableaux et les références non typés, notamment `ref([])` qui était déduit comme `never[]`. Il y avait aussi des paramètres implicitement `any`, des valeurs initialisées à `null` et des erreurs liées aux données de l'API.
- Q7.2 : L'incident 1 n'aurait pas été détecté si `formatAriary` acceptait `number | string`. TypeScript aurait accepté le prix sous forme de chaîne, alors que l'addition aurait pu produire une concaténation et finalement `NaN` à l'affichage.
- Q7.3 : Pour l'incident 3, le compilateur a listé 6 erreurs concernant `plat.nom`, dans `MenuPage.vue`, `PanierPage.vue` et `PlatDetailPage.vue`. Cela correspond aux 6 utilisations trouvées manuellement dans la fiche 05. La recherche manuelle permettait de les trouver, mais TypeScript les signale directement comme des erreurs.
- Q7.4 : Pour l'application seule, `git diff main --stat` indique 316 insertions et 89 suppressions, soit 405 lignes modifiées. La migration a demandé du temps, l'installation d'outils et la correction de nombreuses erreurs. Elle apporte toutefois un bénéfice important : les erreurs de propriétés, d'arguments, de `Promise` et de types sont détectées avant la production. À mon avis, le coût est justifié pour un projet qui doit continuer à évoluer, même si une petite application demande moins de typage.
