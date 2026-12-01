# Application de gestion de bibliothèque

Projet mobile/web construit avec Vue, Ionic, TypeScript et Firebase.

## Application

Le code de l'application se trouve dans [`app/`](./app/). Pour la préparer :

1. Installer les dépendances avec `npm install`.
2. Créer `app/.env.local` à partir de `app/.env.example` et renseigner les
   paramètres de l'application Web Firebase Bibliothèque.
3. Lancer l'application depuis `app/` avec `npm run dev`.

## Fonctionnalités prévues

- Inscription et connexion des membres par e-mail et mot de passe.
- Catalogue partagé de livres et d'exemplaires.
- Demandes d'emprunt et réservations.
- Gestion des livres, des exemplaires et des demandes par le bibliothécaire.
- Historique personnel des emprunts.

Les fonctionnalités seront ajoutées progressivement. Les règles Firestore
devront toujours limiter les accès selon le rôle et l'identifiant du membre.
