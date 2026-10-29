# Réponses — TP Gargote Mobile, partie 1 : Ionic et Vue

Nom et prénom : HERITIANA Liantsoa Fabrice
Groupe : B

Répondez en quelques phrases, avec vos mots. Quand une question demande ce que
vous avez observé, décrivez ce que vous avez réellement vu à l'écran ou dans la console.

## Fiche 01 — Prise en main

- Q1.1 : `ion-router-outlet` affiche la page correspondant à l'adresse courante. Dans `App.vue`, pour afficher la structure principale de l'application, et un autre dans `TabsPage.vue`, pour afficher la page correspondant à l'onglet sélectionné (`menu`, `panier` ou `commandes`). Il y en a deux parce qu'il existe un niveau de navigation global et un niveau de navigation à l'intérieur des onglets.
- Q1.2 :Vue affichait un avertissement dans la console : `Failed to resolve component: ion-note`. 
- Q1.3 : `platsFiltres` est une propriété calculée parce qu'elle dépend de `recherche` et de `plats`. Vue la recalcule automatiquement lorsque l'une de ces données change et peut réutiliser le résultat tant qu'elles ne changent pas. Une fonction appelée dans le template serait réexécutée à chaque rendu, tandis qu'une seconde variable `ref` nous oblige de mettre le mettre a jours dans plusieur endroit.
- Q1.4 : Le slot `fixed` place `ion-refresher` en position fixe dans `ion-content`, au-dessus de la liste qui défile. Cela permet au geste de tirer vers le bas et à l'indicateur de rafraîchissement de fonctionner correctement, même lorsque le contenu est défilé.
