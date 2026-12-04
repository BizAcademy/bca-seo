# BCA SEO

## Production et livraison

- L’hébergement de production cible est Plesk, domaine
  `bcaseo.bizconnectacademy.com`, Node.js 26.13.1 ; pas Replit Core.
- La base reste MariaDB chez Cybrancee. Les secrets sont déjà configurés sur
  le serveur ; ne pas les remplacer ni les ajouter à Git.
- L’utilisateur exige que les secrets proviennent exclusivement de l’environnement
  serveur. Ne pas charger de fichier `.env`, proposer d’y stocker les secrets,
  ni générer automatiquement une clé de remplacement.
- Lire `PLESK.md` avant tout changement de livraison. Le site et l’API doivent être
  compilés avec `pnpm release:plesk` **avant** le commit et le push. Versionner
  ensemble `app.js`, `public/` et `plesk-release/`. Plesk ne doit pas compiler.
- Sur le serveur : récupération GitHub, Deploy Now, Restart App.
- L’utilisateur n’a pas de terminal SSH disponible dans Plesk. Pour ses commandes
  serveur, utiliser l’onglet « Run Node.js commands » ; son champ préfixe déjà `pnpm`.
- Ne pas déduire l’environnement de Passenger de celui du lanceur de commandes :
  leurs variables peuvent différer. Diagnostiquer le processus web sans afficher
  les valeurs des secrets.
- À chaque tâche nécessitant du SQL, fournir systématiquement les requêtes
  exactes à l’utilisateur sans attendre qu’il les demande. Ne pas les exécuter
  automatiquement en production.
- Fournir après les modifications la commande Shell de push GitHub ; ne jamais
  utiliser un push forcé pour résoudre la différence avec le dépôt importé.
- Ne pas annoncer que le site est en ligne tant que le déploiement et ses
  fonctions n’ont pas été vérifiés. La preview Replit n’est pas la production.

## Développement et structure

- Application Expo conservée dans `artifacts/bca-seo`, avec sa preview native et web.
- API d’origine Express + MariaDB dans `artifacts/bca-seo/api`.
- L’API générique `artifacts/api-server` et `lib/db` sont des éléments de
  scaffolding Replit, pas le backend ni la base de production BCA SEO.
- Ne pas migrer BCA SEO vers PostgreSQL ou remplacer son authentification.
- Préparation : `pnpm release:plesk`.
- Vérification sans compilation : `pnpm check:plesk`.
- Démarrage de la version précompilée : `node app.js`.
- Pour la preview Expo, utiliser le workflow existant `artifacts/bca-seo: expo`.
