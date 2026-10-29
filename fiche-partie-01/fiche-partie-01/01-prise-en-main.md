# Fiche 01 — Prise en main d'Ionic

**Durée** : 1 h 30 · **Slides** : deck « Partie 1 — Ionic et Vue », section 2 (architecture, anatomie d'une page, composants), jusqu'à la slide « Au TP : fiche 01 »

## Objectif

Lancer l'application, comprendre comment elle est organisée, puis enrichir la
page du menu avec les composants Ionic.

## 1. Lancer l'API et l'application

Suivez la section « Lancer le projet » du `README.md`. Vous devez voir la liste
des dix plats dans le navigateur, en mode appareil (Ctrl+Maj+M).

**Vérifiez** : arrêtez l'API (Ctrl+C dans le terminal 1), puis rechargez la page.
Le message d'erreur et le bouton « Réessayer » apparaissent. Relancez l'API et cliquez sur « Réessayer ».

## 2. Explorer la structure

Ouvrez le dossier `app/src` et repérez le rôle de chaque fichier :

| Fichier | Rôle |
|---|---|
| `main.js` | crée l'application Vue, active Ionic et le routeur, importe le CSS |
| `App.vue` | la racine : `ion-app` contient un `ion-router-outlet` |
| `router/index.js` | associe chaque adresse (`/tabs/menu`…) à une page |
| `views/TabsPage.vue` | la barre d'onglets du bas |
| `views/MenuPage.vue` | la page du menu, déjà fonctionnelle |
| `services/api.js` | **tous** les appels à l'API passent par ici |
| `utils/format.js` | mise en forme des montants et des dates |
| `theme/variables.css` | les couleurs de l'application |

Ouvrez `MenuPage.vue` et retrouvez la structure obligatoire d'une page :
`ion-page` > `ion-header` > `ion-toolbar` > `ion-title`, puis `ion-content`.

## 3. Une règle propre à Ionic Vue : importer chaque composant

Dans `<script setup>`, chaque composant utilisé dans le template est importé :

```js
import { IonPage, IonHeader, IonList, IonItem } from '@ionic/vue';
```

**Expérience** : retirez `IonNote` de l'import, puis regardez la page et la console (F12). Remettez-le.

## 4. Enrichir la liste des plats

Modifiez **uniquement** `MenuPage.vue`.

**4.1 Description et prix.** Sous le nom de chaque plat, affichez sa description
(`plat.description`), puis le prix en gras et en couleur `primary`. Utilisez
`<ion-text color="primary">`. Supprimez `ion-note`.

**4.2 Plat épuisé.** Quand `plat.disponible` vaut `false`, affichez un badge
« Épuisé » à côté du prix :

```html
<ion-badge v-if="!plat.disponible" color="medium">Épuisé</ion-badge>
```

**4.3 Recherche.** Ajoutez une seconde barre sous le titre, contenant un champ de recherche :

```html
<ion-toolbar>
  <ion-searchbar v-model="recherche" placeholder="Rechercher un plat" :debounce="250" />
</ion-toolbar>
```

Déclarez `const recherche = ref('')`, puis une propriété calculée `platsFiltres`
(`computed`) qui ne garde que les plats dont le nom contient le texte saisi, sans
tenir compte des majuscules. La liste affiche `platsFiltres` et non plus `plats`.
Si aucun plat ne correspond, affichez « Aucun plat ne correspond. ».

**4.4 Filtre par catégorie.** Dans `services/api.js` :

- ajoutez un paramètre facultatif à `getPlats(categorieId)` qui appelle
  `/plats?categorie=…` quand il est fourni ;
- `getCategories()` existe déjà.

Dans la page, ajoutez un `ion-segment` dans une troisième barre :

```html
<ion-segment v-model="categorieChoisie" scrollable @ion-change="charger">
  <ion-segment-button value="toutes"><ion-label>Tout</ion-label></ion-segment-button>
  <ion-segment-button v-for="c in categories" :key="c.id" :value="String(c.id)">
    <ion-label>{{ c.nom }}</ion-label>
  </ion-segment-button>
</ion-segment>
```

Chargez les catégories au démarrage, et faites en sorte que `charger()` envoie le bon
identifiant (ou rien si « Tout » est choisi).

**4.5 Tirer pour rafraîchir.** Juste après `<ion-content>` :

```html
<ion-refresher slot="fixed" @ion-refresh="rafraichir">
  <ion-refresher-content />
</ion-refresher>
```

```js
async function rafraichir(event) {
  await charger();
  event.target.complete(); // arrête l'animation
}
```

**Vérifiez** : tirez la liste vers le bas avec la souris en mode appareil.

## Défi

Changez la couleur `secondary` dans `theme/variables.css` et observez quels éléments changent.
Puis activez le mode sombre de votre système : que devient l'application ?

## Questions

- **Q1.1** Quel est le rôle de `ion-router-outlet` ? Où en trouve-t-on dans le projet, et pourquoi y en a-t-il deux ?
- **Q1.2** Qu'avez-vous observé quand `IonNote` n'était plus importé ?
- **Q1.3** Pourquoi `platsFiltres` est-il une propriété calculée plutôt qu'une fonction appelée dans le template ou une seconde variable `ref` ?
- **Q1.4** Pourquoi le slot `fixed` sur `ion-refresher` ? Cherchez la réponse dans la documentation du composant.
