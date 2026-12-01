# Projet : application de gestion de bibliothèque

## Objectif

Créer une application mobile/web de gestion d'une bibliothèque. Les membres
peuvent consulter le catalogue, demander à emprunter un livre, réserver un livre
indisponible et suivre leurs emprunts. Le bibliothécaire gère le catalogue, les
exemplaires et les demandes.

## Rôles

### Membre

- Peut créer un compte avec son adresse e-mail et son mot de passe.
- Devient automatiquement membre après son inscription.
- Peut consulter et rechercher les livres du catalogue.
- Peut voir le nombre d'exemplaires et leur disponibilité.
- Peut envoyer une demande d'emprunt lorsqu'un exemplaire est disponible.
- Peut réserver un livre lorsqu'aucun exemplaire n'est disponible.
- Peut consulter ses demandes, ses emprunts en cours et son historique.
- Peut signaler qu'il a rapporté un livre ; le bibliothécaire confirme le retour.

### Bibliothécaire

- Possède un compte créé ou autorisé séparément ; l'inscription publique ne
  permet pas de choisir le rôle bibliothécaire.
- Peut ajouter et modifier les fiches du catalogue.
- Peut ajouter des exemplaires à un livre ou en retirer.
- Peut accepter ou refuser les demandes d'emprunt et de réservation.
- Confirme la remise d'un exemplaire au membre et son retour physique.
- Peut marquer un exemplaire comme disponible, réservé, emprunté.
- Peut consulter les demandes, emprunts et membres pour administrer la
  bibliothèque.

## Catalogue et exemplaires

Une fiche de catalogue décrit un livre : titre, auteur, description, catégorie
et nombre de pages, par exemple. Les exemplaires sont les copies physiques de ce
livre. Chaque exemplaire possède son propre statut.

Les statuts prévus pour un exemplaire sont :

- **Disponible** : peut être demandé pour un emprunt.
- **Réservé** : mis de côté pour un membre après acceptation de sa demande.
- **Emprunté** : remis au membre ; une date de retour prévue est associée.

Le nombre d'exemplaires disponibles peut être calculé à partir des exemplaires
et de leurs statuts, plutôt que modifié comme un compteur indépendant.

## Parcours d'emprunt et de réservation

1. Le membre consulte un livre et ses exemplaires.
2. S'il y a un exemplaire disponible, il envoie une demande d'emprunt.
3. Le bibliothécaire accepte ou refuse la demande.
4. Après acceptation, l'exemplaire est réservé pour le membre.
5. Quand le bibliothécaire remet physiquement l'exemplaire, il confirme le prêt.
   L'exemplaire passe à **Emprunté** et la date de retour prévue est enregistrée.
6. Le membre rapporte le livre et peut signaler le retour dans l'application.
7. Le bibliothécaire confirme avoir récupéré le livre et l'exemplaire repasse à
   **Disponible**.

Si aucun exemplaire n'est disponible, le membre peut envoyer une demande de
réservation. Le bibliothécaire la traite et, lorsqu'un exemplaire est libre, peut
le mettre de côté pour le membre.

## Statuts des demandes et emprunts

- **Demande** : en attente, acceptée ou refusée.
- **Réservation acceptée** : en attente de retrait, puis terminée ou expirée.
- **Emprunt** : en cours ou retourné.

L'acceptation d'une demande et la remise physique du livre sont deux actions
distinctes. De même, un signalement de retour par le membre ne rend pas à lui seul
l'exemplaire disponible : le bibliothécaire confirme le retour.

## Recherche et listes

L'application proposera notamment :

- recherche par titre ou auteur ;
- filtres par catégorie et disponibilité ;
- tri du catalogue, par exemple par titre ou auteur ;
- liste des demandes et réservations du membre ;
- historique des emprunts du membre ;
- vue de gestion pour le bibliothécaire : demandes en attente, prêts en cours et
  retours à confirmer.

## Données et accès

- Firebase Authentication gère l'inscription et la connexion.
- Cloud Firestore stocke le catalogue, les exemplaires, les demandes et les
  emprunts.
- Le catalogue est consultable par tous les utilisateurs.
- Les membres accèdent à leurs propres demandes, emprunts et historique.
- Le bibliothécaire dispose de droits de gestion attribués de façon sécurisée,
  jamais choisis librement dans le formulaire d'inscription.
