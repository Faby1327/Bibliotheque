# Réponses — TP Gargote Mobile, partie 1 : Ionic et Vue

Nom et prénom : HERITIANA Liantsoa Fabrice
Groupe : B

Répondez en quelques phrases, avec vos mots. Quand une question demande ce que
vous avez observé, décrivez ce que vous avez réellement vu à l'écran ou dans la console.

## Fiche 04 — La commande

- Q4.1 : Même avec `type="number"`, `ion-input` renvoie généralement la valeur saisie sous forme de chaîne, par exemple `'4'`. `Number(table.value)` la convertit en nombre `4`, ce qui correspond au format attendu par l'API et permet de vérifier correctement la table. Une valeur vide devient toutefois `0`, que l'API doit refuser comme table invalide.
- Q4.2 : `finally` s'exécute après le `try`, qu'il y ait un succès ou une erreur dans le `catch`. Dans `envoyer()`, il sert à fermer l'indicateur de chargement et à remettre `envoi` à `false`. Sans `finally`, une erreur pourrait laisser le chargement affiché et le bouton désactivé, empêchant l'utilisateur de réessayer.
- Q4.3 : L'API doit vérifier la table car elle est la source de vérité et peut recevoir des requêtes qui ne viennent pas de l'application, ou des données modifiées par un utilisateur. La validation côté serveur est donc indispensable pour garantir l'intégrité des données. Il faut aussi vérifier côté application pour afficher rapidement une erreur claire à l'utilisateur, mais cette vérification côté client ne remplace jamais celle de l'API.
