# Réponses — TP Gargote Mobile, partie 1 : Ionic et Vue

Nom et prénom : HERITIANA Liantsoa Fabrice
Groupe : B

Répondez en quelques phrases, avec vos mots. Quand une question demande ce que
vous avez observé, décrivez ce que vous avez réellement vu à l'écran ou dans la console.

## Fiche 03 — Le panier

- Q3.1 : Si `const lignes = ref([])` était placé à l'intérieur de `usePanier()`, chaque appel à `usePanier()` créerait un nouveau panier indépendant. Le menu, la page de détail, l'onglet et la page Panier ne partageraient donc plus le même état : un plat ajouté depuis une page pourrait ne pas apparaître dans les autres. En le déclarant à l'extérieur de la fonction, toutes les pages utilisent le même `ref`.
- Q3.2 : Sans `.stop.prevent`, le clic sur le bouton d'ajout pouvait se propager jusqu'au `ion-item`, qui possède aussi un `router-link`. Le plat était alors ajouté au panier, mais la navigation vers sa page de détail pouvait également se déclencher. `.stop` arrête la propagation de l'événement vers le parent et `.prevent` empêche le comportement par défaut du lien.
- Q3.3 : `l.plat.prix * l.quantite` fonctionne, car l'opérateur `*` convertit automatiquement la chaîne de prix en nombre si elle contient une valeur numérique. En revanche, `t + l.plat.prix` ne convient pas : l'opérateur `+` peut faire une concaténation dès qu'une des valeurs est une chaîne. Même avec une quantité de 1, on obtiendrait une chaîne comme `06000.00` puis des valeurs collées les unes aux autres, au lieu d'un total numérique. Il faut donc utiliser `Number(l.plat.prix)`, comme dans le calcul actuel.
