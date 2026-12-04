# BCA SEO

## Déploiement Plesk précompilé

Lire **[PLESK.md](PLESK.md)** pour la production sur
`https://bcaseo.bizconnectacademy.com`. Le point de démarrage est `app.js` à la
racine ; la livraison comprend `public/` et `plesk-release/`, sans build sur Plesk.

Les sources utilisées par cette livraison sont dans `artifacts/bca-seo/src`
et `artifacts/bca-seo/api/src`. Les dossiers d’origine `mobile/` et `api/`
ci-dessous sont conservés, mais ne sont pas les entrées du build Plesk.
Modifier les sources actives, puis lancer `pnpm release:plesk` avant le commit.
Ne pas appliquer les anciennes commandes de build VPS ci-dessous à Plesk.

Application de référencement : professionnels (métier, CV, portfolio, réalisations,
expérience, études, WhatsApp) et établissements (logements, hôtels, restaurants,
piscines, écoles…), avec recherche par mot-clé et panneau d'administration.

```
BCA-SEO/
├── mobile/   Application React Native Expo (Android, iOS et web)
└── api/      API Node.js + TypeScript + MariaDB (à installer sur le VPS Cybrancee)
```

## Fonctionnement

- Toute annonce créée ou modifiée passe **en attente** : elle n'apparaît dans la
  recherche qu'après validation par un administrateur (onglet « Admin »).
- La recherche ignore accents et majuscules et comprend les mots courants :
  « appartement », « maison », « studio » trouvent les logements, etc.
- Un compte suspendu ne peut plus se connecter et ses annonces sont masquées.
- Fichiers : photos JPG/PNG/WebP (10 Mo), vidéos MP4/MOV/WebM (50 Mo), CV en PDF.
- Pages d'accueil (avant connexion) : l'image de chacune des 5 pages se change dans
  l'onglet Admin › Accueil. Sans image choisie, l'illustration intégrée s'affiche.
- Après chaque mise à jour du code sur le VPS, relancer `npm run db:migrate` :
  les nouvelles tables sont créées, les données existantes ne sont pas touchées.

## Lancer en local (Windows)

1. MariaDB de test : `mariadbd --defaults-file=<dossier data>\my.ini` (port 3307).
2. API : `cd api` puis `npm run dev` (port 4000). Fichier `api/.env` déjà créé pour les tests.
3. App web : `cd mobile` puis `npx expo start --web` (port 8081).
4. Sur téléphone : installer **Expo Go**, lancer `npx expo start` et scanner le QR code.
   Dans `mobile/.env`, mettre `EXPO_PUBLIC_API_URL=http://<IP du PC>:4000`.
5. Bouton « Rejoindre la communauté » (écran de connexion) : il n'apparaît que si
   `mobile/.env` contient `EXPO_PUBLIC_COMMUNITY_URL=https://chat.whatsapp.com/...`.

## Mise en production sur le VPS Cybrancee

Prérequis sur le VPS (Ubuntu/Debian) : Node.js 22 ou plus, MariaDB 10.6 ou plus, Nginx.

```bash
# 1. Base de données
sudo mariadb -e "CREATE DATABASE bca_seo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  CREATE USER 'bca_seo'@'localhost' IDENTIFIED BY 'MOT_DE_PASSE_FORT';
  GRANT ALL PRIVILEGES ON bca_seo.* TO 'bca_seo'@'localhost'; FLUSH PRIVILEGES;"

# 2. API
cd /var/www/bca-seo/api
cp .env.example .env        # remplir DB_PASSWORD, JWT_SECRET, PUBLIC_URL=https://api.ton-domaine.com,
                            # CORS_ORIGINS=https://ton-domaine.com, TRUST_PROXY=1
npm ci
npm run db:migrate
npm run build
npx pm2 start dist/server.js --name bca-seo-api && npx pm2 save

# 3. Premier administrateur (après t'être inscrit dans l'app)
npm run make-admin -- ton@email.com
```

Nginx : `api.ton-domaine.com` → `proxy_pass http://127.0.0.1:4000;` avec
`client_max_body_size 60m;`, puis HTTPS avec `certbot --nginx`.

### Site web

```bash
cd mobile
# mobile/.env : EXPO_PUBLIC_API_URL=https://api.ton-domaine.com
npx expo export --platform web     # génère mobile/dist
```

Copier `mobile/dist` sur le VPS et le servir avec Nginx
(`try_files $uri /index.html;` pour que toutes les pages fonctionnent).

### Play Store et App Store

Les applications sont compilées dans le cloud par Expo (EAS), sans Mac :

```bash
cd mobile
npx eas-cli@latest login
npx eas-cli@latest build --platform android   # fichier .aab pour le Play Store
npx eas-cli@latest build --platform ios       # pour l'App Store
npx eas-cli@latest submit --platform android
npx eas-cli@latest submit --platform ios
```

Comptes nécessaires : Google Play Console (25 $ une fois) et Apple Developer (99 $ / an).
Avant la publication : remplacer les icônes de `mobile/assets/images` par le logo BCA SEO.
