# Réponses — TP Gargote Mobile, partie 1 : Ionic et Vue

Nom et prénom :HERITIANA Liantsoa Fabrice
Groupe : B

Répondez en quelques phrases, avec vos mots. Quand une question demande ce que
vous avez observé, décrivez ce que vous avez réellement vu à l'écran ou dans la console.

## Fiche 02 — Navigation

- Q2.1 : Pour le parcours « Menu → Panier → Menu → un plat → retour »,
- MENU onMounted
- MenuPage.vue:98 MENU ionViewDidLeave
- MenuPage.vue:97 MENU ionViewWillEnter
- MenuPage.vue:98 MENU ionViewDidLeave
- MENU ionViewWillEnter
- onMounted s'est executer qu'une seule fois.

- Q2.2 : Il faudra charger les données dans `onIonViewWillEnter`, car ce hook est exécuté chaque fois que la page devient visible. `onMounted` ne convient pas seul, car il ne s'exécute qu'une fois lors de la création de la page. Avec le cache Ionic, revenir sur l'onglet Commandes ne recréerait pas forcément la page et les données pourraient donc être anciennes.
- Q2.3 : `router-link` sur un `ion-item` utilise le routeur Vue/Ionic : il change de page sans recharger toute l'application, conserve la pile de navigation et permet les animations Ionic. Un simple `<a href>` utilise la navigation classique du navigateur : il peut recharger la page, ne gère pas correctement la pile Ionic et ne garantit pas les mêmes animations ni la conservation de l'état des pages.
