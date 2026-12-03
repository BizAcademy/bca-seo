# BCA SEO — import pour preview

Source : https://github.com/BizAcademy/bca-seo

Version GitHub importée : `1235b9cbf8744d650fb1883861acdbd98e11f6cd`
(3 décembre 2026). Nouveaux textes et disposition de l'accueil, connexion
intégrée à la présentation et gestion des images d'accueil dans l'administration
repris du dépôt.

La nouvelle table `welcome_images` est fournie dans `api/db/schema.sql`.
Elle n'a pas été créée sur une base distante : aucune base MariaDB n'est
connectée ici.

Les écrans, l'identité native, les ressources et le code métier du dépôt sont
conservés. Le dossier `api/` contient l'API MariaDB d'origine ; il n'est pas
connecté à une base dans cet environnement.

Seuls le nom du paquet, les commandes de lancement Replit et le périmètre du
typecheck ont été adaptés à l'import. Les dépendances de l'application restent
celles du dépôt.

La preview affiche l'accueil visiteurs du dépôt. L'inscription, la connexion
et les annonces nécessitent une API opérationnelle, configurée avec
`EXPO_PUBLIC_API_URL`, et sa base MariaDB. Aucune authentification de démonstration
ni aucun contournement de connexion n'a été ajouté.

Vérifications : typecheck réussi, fichiers source et ressources identiques
à l'archive GitHub, et nouvel accueil confirmé dans la preview web. Les parcours
connectés n'ont pas été vérifiés, l'API MariaDB n'étant pas configurée ici.
Le lint d'origine ne démarre pas à cause d'une incompatibilité transitive
entre `eslint-plugin-react-hooks` et `zod-validation-error` ; les écrans n'ont
pas été modifiés pour contourner ce problème d'outillage.
