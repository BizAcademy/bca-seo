---
name: Préservation du projet importé
description: Limites de l’import initial de BCA SEO et choix à préserver.
---

Conserver l’application du dépôt BizAcademy/bca-seo, notamment son authentification
et sa base MariaDB, sans la remplacer par une application reconstruite ou une
base PostgreSQL par défaut.

**Why:** l’utilisateur a demandé d’ouvrir son projet existant en preview et a
précisé qu’il donnerait les nouvelles fonctionnalités plus tard.

**How to apply:** lors d’une évolution, partir du code importé et demander un
accord explicite avant toute migration de stockage ou remplacement de
l’authentification. Une preview seule ne signifie pas que l’API MariaDB est
connectée. Les consignes de production Plesk et de livraison précompilée sont
dans `replit.md` et `PLESK.md`, pas dans la configuration de preview.
