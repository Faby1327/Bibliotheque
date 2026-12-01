# Application Bibliothèque

Application mobile de gestion de bibliothèque construite avec Ionic, Vue,
TypeScript et Firebase Authentication / Cloud Firestore.

## Préparation

1. Installer les dépendances avec `npm install`.
2. Créer un fichier `.env.local` à partir de `.env.example`.
3. Renseigner la configuration de l'application Web du projet Firebase
   Bibliothèque dans `.env.local`.
4. Lancer l'application avec `npm run dev`.

Le catalogue, les exemplaires, les demandes et les emprunts seront ajoutés par
étapes. Les règles Firestore devront protéger les données des membres et les
actions du bibliothécaire.
