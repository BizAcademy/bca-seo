# BCA SEO — livraison précompilée pour Plesk

Production cible : **https://bcaseo.bizconnectacademy.com**, Node.js **26.13.1**,
MariaDB chez **Cybrancee**. Ni l’application en production, ni son démarrage
ne dépendent de Replit.

## Réglage initial dans Plesk

La capture fournie indique `app.js` absent et un Document Root terminé par
`/api`. Après avoir déployé ce dépôt à la racine du domaine :

| Paramètre | Valeur |
| --- | --- |
| Application Root | `/bcaseo.bizconnectacademy.com` |
| Document Root | `/bcaseo.bizconnectacademy.com/public` |
| Application Startup File | `app.js` |
| Node.js Version | `26.13.1` |
| Application Mode | `production` |
| Application URL | `https://bcaseo.bizconnectacademy.com` |

Le répertoire Git déployé doit contenir directement `app.js`, `public/` et
`plesk-release/` (pas dans un sous-dossier supplémentaire). Conserver les
variables d’environnement déjà configurées sur le serveur. Supprimer d’éventuelles
actions de déploiement qui lancent un build, `npm install`, un nettoyage de
`uploads/` ou une migration automatique. Aucun bouton « NPM install » ni
commande de build n’est nécessaire pour la version livrée.

`app.js` démarre le serveur compilé. Passenger intercepte son premier `listen()`.
Le site est servi depuis `public/`, l’API d’origine depuis `/api`, les fichiers
utilisateurs depuis `/uploads` et `/api/uploads`. Ne jamais définir le dépôt
entier comme Document Root : les sources et secrets ne sont pas publics.

## Préparer chaque nouvelle version AVANT son envoi

Depuis le poste de développement, avec les dépendances installées :

```sh
pnpm install --frozen-lockfile
pnpm release:plesk
git add app.js public plesk-release tools .github PLESK.md \
  package.json pnpm-lock.yaml pnpm-workspace.yaml .gitignore .replitignore \
  artifacts/bca-seo scripts/package.json replit.md .agents/memory
git commit -m "Préparer la version BCA SEO pour Plesk"
# Depuis un clone dont origin pointe sur BizAcademy/bca-seo :
git push origin HEAD:main
```

Avant un push, vérifier que `origin` pointe vers `BizAcademy/bca-seo` et récupérer
les changements distants. Ne pas forcer le push et ne pas remplacer l’historique
GitHub. Si la branche distante a avancé, intégrer ses changements avant l’envoi.
Le build ne doit contenir ni `.env`, ni secrets, ni les fichiers des utilisateurs.

`pnpm release:plesk` vérifie les types du mobile et de l’API, exporte Expo web
avec l’adresse publique de l’API, inclut les dépendances JavaScript serveur dans
un seul fichier et teste une copie isolée sans `node_modules`.
La configuration Plesk des secrets reste lue au démarrage, pas incorporée au build.

`public/` et `plesk-release/` sont **volontairement versionnés** : ne pas les
supprimer du commit, ne pas les ignorer et ne pas y enregistrer d’uploads.
Les fichiers compilés font environ quelques mégaoctets, pas une copie
de `node_modules`. Les fichiers temporaires sont exclus dans `generated-artifacts/`.

`pnpm check:plesk` compare les empreintes des sources et des fichiers compilés :
si un fichier entrant a changé, refaire le build avant le commit.
Le contrôle GitHub exécute cette vérification et les tests sous Node.js 26.13.1,
sans installer de dépendances ni compiler. **Un contrôle rouge interdit de
considérer la version prête**, même si Plesk autorise techniquement Deploy Now.

## Sur Plesk, après le push

1. Attendre le contrôle GitHub vert.
2. Récupérer la dernière version GitHub dans Plesk.
3. Cliquer **Deploy Now**, puis **Restart App**.
4. Ouvrir le site, recharger directement `/welcome` et `/login`.
5. Vérifier `/api/health` : il doit renvoyer `{"ok":true}`.
6. Vérifier une vraie connexion, l’administration et une image utilisateur.

Le healthcheck vérifie le serveur, **pas** la connexion MariaDB ni l’existence
des tables. Les tests automatisés n’utilisent pas la base distante et ne
prouvent pas que les secrets, le réseau MariaDB ou la configuration Plesk sont corrects.
Sans accès au panneau et à la base de production, ces derniers points restent
à vérifier après déploiement.

## Secrets, données et fichiers persistants

- Ne pas modifier ni écraser les secrets existants : `DB_HOST`, `DB_PORT`,
  `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, etc.
- L’API lit les secrets exclusivement dans `process.env`, transmis par Plesk.
  Aucun fichier `.env` n’est chargé, même si `DOTENV_CONFIG_PATH` est renseigné.
  Aucune clé de remplacement n’est générée. Ne pas stocker les secrets dans un
  fichier du projet, même ignoré par Git.
- Dans **Node.js → Environment**, définir les variables personnalisées pour
  cette application, enregistrer les modifications du panneau, puis redémarrer
  l’application. Une commande qui affiche une clé aléatoire ne l’enregistre pas.
  `JWT_SECRET` doit contenir au moins 32 caractères et rester identique entre
  les déploiements. Ne jamais transmettre sa valeur dans les captures ou journaux.
- Si une variable reste signalée absente ou vide après son enregistrement,
  le processus Node.js ne la reçoit pas correctement : vérifier les réglages de
  cette application dans Plesk et la date du dernier journal après redémarrage.
  Ne pas contourner ce problème avec un `.env`, un secret dans le code ou un build.
  Si nécessaire, demander à l’administrateur Plesk de vérifier la transmission
  des variables personnalisées à Passenger, sans divulguer leurs valeurs.
- En cas de variable obligatoire absente, le journal contient une ligne
  `[BCA_ENV_DIAGNOSTIC]` produite par le processus web lui-même. Elle indique
  uniquement `presente`, `absente`, `vide` ou `espaces_uniquement` pour les six
  paramètres attendus. Les noms ressemblants sont signalés avec les espaces et
  caractères invisibles échappés, sans les accepter automatiquement.
  Aucune valeur ni longueur de secret n’est affichée. Ce diagnostic n’est pas
  une route publique et ne change aucune variable. Le lanceur « Run Node.js
  commands » peut avoir un environnement différent : son résultat seul ne
  permet pas de conclure sur celui de Passenger.
- `PUBLIC_URL` doit désigner l’adresse publique servant les médias, ici
  `https://bcaseo.bizconnectacademy.com` si aucune adresse distincte n’est utilisée.
- Derrière le proxy Plesk, conserver/configurer `TRUST_PROXY=1` selon la chaîne
  de proxy du serveur ; ne pas faire confiance à des en-têtes arbitraires.
- `CORS_ORIGINS`, si renseigné, doit autoriser le domaine du site.
- **Conserver exactement `UPLOAD_DIR` et les anciens fichiers**. Un chemin
  absolu vers un dossier persistant hors des fichiers déployés est préférable.
  Si la variable n’est pas définie, le dossier est `uploads/` à la racine de
  l’application. Ne pas déplacer des fichiers existants sans plan explicite.
- Aucun build, test ou redémarrage n’efface `.env`, les uploads ou les tables.
- Vérifier que Plesk autorise les envois de 50 Mo ; un plafond HTTP de 60 Mo ou
  plus est nécessaire pour inclure l’enveloppe multipart.
- Les liens externes publics comme `EXPO_PUBLIC_COMMUNITY_URL` sont des paramètres
  du site **au moment du build**. Les changer sur le serveur seul ne recompile
  pas le navigateur. Ne jamais préfixer un secret par `EXPO_PUBLIC_`.

## Carte du quartier (Google Maps)

La fiche d’un professionnel affiche une carte de son quartier dès que la variable
facultative `GOOGLE_MAPS_EMBED_KEY` est définie dans **Node.js → Environment**,
puis l’application redémarrée. Aucun nouveau build ni SQL n’est nécessaire.
Sans cette variable, la fiche garde le bouton « Ouvrir dans Google Maps ».

1. [Google Cloud Console](https://console.cloud.google.com/) : créer un projet
   et lui associer un compte de facturation. La Maps Embed API est gratuite et
   illimitée, mais Google exige ce compte.
2. Activer **Maps Embed API** (bouton **Enable**).
3. **Google Maps Platform → Keys & Credentials → Create credentials → API key**.
4. Restreindre la clé avant de l’utiliser :
   - **Application restrictions → Websites**, avec deux lignes :
     `bcaseo.bizconnectacademy.com` et `bcaseo.bizconnectacademy.com/*` ;
   - **API restrictions** : `Maps Embed API` uniquement.
5. Enregistrer la clé dans Plesk, jamais dans le dépôt, puis **Restart App**.

Cette clé est visible dans le navigateur des visiteurs, c’est normal : ce sont les
restrictions de l’étape 4 qui la protègent. Si la carte affiche un message d’erreur
de Google, vérifier la facturation, l’API activée et les deux lignes du domaine.

## SQL

Cette préparation Plesk ne change pas le schéma. Aucune migration ne s’exécute
au démarrage. Pour chaque prochaine tâche, fournir les requêtes SQL exactes
avec l’ordre d’exécution et indiquer quand aucune requête n’est nécessaire.

Si la fonctionnalité existante des images d’accueil n’a jamais été migrée,
la seule table ajoutée lors de la précédente importation était :

```sql
CREATE TABLE IF NOT EXISTS welcome_images (
  slide VARCHAR(20) NOT NULL,
  path VARCHAR(255) NOT NULL,
  updated_at DATETIME NOT NULL
    DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (slide)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
```

La photo de profil demande une colonne de plus. À exécuter **avant** de déployer
la version qui l'introduit (sans effet sur la version précédente, et sans risque
si la requête est lancée deux fois) :

```sql
ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_path VARCHAR(255) NULL AFTER city;
```

Sans cette colonne, le site reste consultable, mais l'envoi d'une photo de profil échoue.

Exécuter, si nécessaire, dans la base MariaDB existante, après sauvegarde.
Ne pas recréer la base et ne pas lancer de migration destructive.

## Retour arrière

Conserver une sauvegarde avant le premier déploiement. Pour revenir à une version
applicative précédente, déployer ensemble son `app.js`, son `public/` et son
`plesk-release/`, puis redémarrer ; ne jamais mélanger les fichiers de deux builds.
La restauration du code ne restaure pas la base : ne pas inverser une migration
sans procédure et sauvegarde adaptées.

## Documentation de référence

- [Plesk : installation et démarrage Node.js](https://support.plesk.com/hc/en-us/articles/12377084794263-How-to-install-and-run-Node-js-application-in-Plesk)
- [Passenger : fonctionnement du port Node.js](https://www.phusionpassenger.com/library/indepth/nodejs/reverse_port_binding.html)
