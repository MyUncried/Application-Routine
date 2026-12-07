# DISTANCE-GPS-DOC — documentation Distance et mesure GPS avant développement

- **Objectif :** consigner la conception Distance / GPS (v1.2 et décisions prises pendant la finalisation Figma du 07/12/2026) et la propager dans la documentation officielle, avant le plan technique et le développement.
- **Branche :** `docs/distance-gps-20261207`, depuis `origin/main` (`55131e26`).
- **Type :** documentation, classe B (évolutions validées par Hermann). Aucun fichier applicatif modifié.

## Périmètre demandé / traité

Demandé : « mets à jour la documentation, la prochaine étape est le développement ». Traité : conception consolidée, registre, chapitres 04, 05, 07, 08, 09, 10, 13, document des formats, PRODUCT.md, INDEX.md, politique de confidentialité provisoire.

## Modifications

| Fichier | Modification |
|---|---|
| `docs/KODJO-Conception-distance-GPS-2026-12-07.md` | Nouveau : mode Distance, unités, GPS par exercice, formats, mesure du résultat, exécution, guidage, résultats, Figma, points techniques, À CLARIFIER |
| ch07 Registre | D-656 à D-664 ; D-607 annoté (objectif de répétitions Tabata / 30/30 / HIIT remplacé) |
| ch04 | Définitions « mode Durée ou Répétitions » annotées (D-656) |
| ch05 | MVP : Distance et mesure GPS |
| ch08 | Pause automatique en arrière-plan : exception GPS (D-662) |
| ch09 | Complément de données |
| ch10 | RM-284 à RM-291 |
| ch13 | Point ouvert « distance » annoté ; complément CE-UI-14 ; CE-DIST-01 à CE-DIST-03 |
| Formats | Point ouvert et limite connue annotés ; For time, AMRAP simple, Tabata / 30/30 annotés ; § 17 |
| PRODUCT.md, INDEX.md | Entrées Distance |
| ch07, ch10, ch13 CE-UI-08, conception § 9 | D-665 : « Valeurs saisies » limitées aux données saisies à la main ; D-613 annotée |
| Figma (hors dépôt) | Ligne « Gainage » retirée des cinq écrans de synthèse ; écran « Distance : clavier numérique » ; tableaux des séries de la Progression standardisés (Formats § 16 annoté) |
| Politique de confidentialité provisoire | Section « Localisation » (à valider juridiquement) |

| `.github/orchestration/briefs/2026-12-07_DISTANCE-GPS-PROGRAMME.md` | Nouveau : programme de développement en lots (prompt de la session de développement) |

## Constats

- Les numéros D-650 à D-655 et RM-277 à RM-283 sont pris par la PR #464 non fusionnée : la numérotation commence à D-656 et RM-284 pour éviter toute collision.
- Les décisions conversationnelles DIST, UNI, FMT-D et GPS (contre-revue, E03) sont consignées sous leur forme consolidée (D-656 à D-664), sans recopie individuelle de chaque identifiant, faute de leurs textes d'origine dans le dépôt.
- Décisions du 07/12 qui modifient la conception v1.2 : GPS par exercice (remplace GPS-01/02 et ARB-2) ; mesure du résultat sans cible et limitée à l'exercice libre, Tabata, 30/30, HIIT et EMOM ; ligne Mode retirée de Tabata, 30/30, HIIT ; grande valeur selon la grandeur de l'objectif ; unité au clavier ; seuils impériaux 100 / 50 / 10 yd.

## Preuves et tests

- `git diff --check` : aucun défaut.
- Liens Markdown relatifs des fichiers modifiés : 0 lien cassé.
- Identifiants D-656 à D-664, RM-284 à RM-291, CE-DIST-01 à CE-DIST-03 : nouveaux, sans doublon.
- Tests applicatifs : non applicables (documentation seule).

## Hypothèses non démontrées / hors périmètre

- Permissions natives (`app.json`), migration `execution_mode`, `results.ts` : relèvent du plan technique.
- Android : faisabilité non démontrée.
- La PR expérimentale #466 n'est ni fusionnée ni reprise.

## Arbitrages rendus (07/12/2026, Hermann)

1. GPS activé par défaut, y compris en mode Distance.
2. Sécurité de 2 h : une progression GPS fiable vaut activité.
3. Règles d'annonce d'approche validées ; le seuil de 10 m est vérifié en recette.

Aucun point À CLARIFIER restant.

## Vérifications sur appareil réel

Aucune à ce stade (documentation) ; la recette physique iOS et Android est prévue au lot de développement.

## Commit final et état Git

Voir le message de livraison (hash du commit contenant ce rapport, branche poussée, PR ouverte sans fusion).
