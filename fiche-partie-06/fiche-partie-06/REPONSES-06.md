# Réponses — TP Gargote Mobile, partie 2 : de JavaScript à TypeScript

Nom et prénom :HERITIANA Liantsoa Fabrice
Groupe : B

Répondez en quelques phrases, avec vos mots. Quand une question demande ce que
vous avez observé, décrivez ce que vous avez réellement vu à l'écran ou dans la console.

## Fiche 06 — Mini-cours TypeScript

Score obtenu à `npm run ts` : … / 10

- Q6.1 : Si je retire un `case`, TypeScript signale que la fonction peut ne pas retourner de valeur alors que son type de retour est `string` : `Function lacks ending return statement and return type does not include 'undefined'`. C'est utile car, si on ajoute un nouveau statut, le compilateur nous oblige à prévoir son libellé au lieu de l'oublier silencieusement.
- Q6.2 : Avec `premier(liste: any[]): any`, le résultat est `any` : TypeScript ne connaît plus son type et laisse passer des utilisations incorrectes. Avec `premier<T>(liste: T[]): T | undefined`, TypeScript déduit le type des éléments. Pour `premier([3, 4])`, le résultat est `number | undefined`, car la liste peut être vide. Le générique conserve donc la sécurité de typage sans utiliser `any`.
- Q6.3 : Les données du réseau sont typées `unknown` car le serveur peut renvoyer une mauvaise structure, une erreur ou des éléments invalides. `unknown` oblige à vérifier la donnée avant d'utiliser ses propriétés. La garde `estPlat`, qui retourne `x is Plat`, vérifie la structure et permet ensuite à TypeScript de considérer les éléments valides comme des `Plat`.
