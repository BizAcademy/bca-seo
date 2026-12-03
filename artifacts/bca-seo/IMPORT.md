# BCA SEO — import pour preview

Source : https://github.com/BizAcademy/bca-seo

Les écrans, l'identité native, les ressources et le code métier du dépôt sont
conservés. Le dossier `api/` contient l'API MariaDB d'origine ; il n'est pas
connecté à une base dans cet environnement.

Seuls le nom du paquet, les commandes de lancement Replit et le périmètre du
typecheck ont été adaptés à l'import. Les dépendances de l'application restent
celles du dépôt.

La preview affiche l'écran de connexion d'origine. L'inscription, la connexion
et les annonces nécessitent une API opérationnelle, configurée avec
`EXPO_PUBLIC_API_URL`, et sa base MariaDB. Aucune authentification de démonstration
ni aucun contournement de connexion n'a été ajouté.

Vérifications : typecheck réussi et écran de connexion confirmé dans la preview
web. Le lint d'origine ne démarre pas à cause d'une incompatibilité transitive
entre `eslint-plugin-react-hooks` et `zod-validation-error` ; les écrans n'ont
pas été modifiés pour contourner ce problème d'outillage.
