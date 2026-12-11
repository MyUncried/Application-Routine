# CONCEPTION-PALIERS-INTEG — mise à jour de la conception et intégration documentaire

- **Objectif :** produire la version Markdown à jour du document de conception « Programmes, phases et paliers » et l'intégrer à la documentation officielle (D-650 à D-655).
- **Branche :** `docs/conception-paliers-integ-20261204`, créée depuis `docs/contre-revue-paliers-20261204` (départ `9e5f388ca`).
- **Type :** documentation, classe B (évolution validée par Hermann le 04/12/2026, arbitrages K1 à K6). Aucun fichier applicatif modifié.

## Périmètre demandé / traité

Demandé : conception consolidée ; cohérence du registre ; propagation ch04, ch09, ch10, ch13, ch05, PRODUCT.md, INDEX.md ; rapport, commit, PR sans fusion. Traité : intégralement.

## Modifications

| Fichier | Modification |
| --- | --- |
| `docs/KODJO-Conception-programmes-phases-paliers-2026-12-04.md` | Nouveau : conception consolidée (principes, objets, rattachement, phases, paliers, paramètres éligibles, planification, référence, iso-structure, franchissement, démarrage différé, affichage, étapes, cas de la course, À CLARIFIER) |
| ch07 Registre | Lien vers la conception sur D-650 à D-655 ; annotation de D-576 (bornes de nouveau appliquées dans la cible) |
| ch04 Modèle fonctionnel | Sous-section « Programmes, phases et paliers » ; deux écrans « à concevoir » annotés comme remplacés par D-650 |
| ch05 Versions | Point ouvert 3 annoté ; section « étapes de mise en œuvre » (1 paliers, 2 phases, 3 enchaînements) |
| ch09 Modèle de données | Ligne Programme–Routine annotée ; complément : Phase, Palier, Paramètre suivi, Valeur de palier, Règle de franchissement, Démarrage différé, Événement de palier |
| ch10 Règles | RM-277 à RM-283 |
| ch13 Contrats d'écran | CE-PROG-04 Matrice des paliers et CE-PROG-05 Phases, À CONCEVOIR |
| PRODUCT.md, INDEX.md | Entrées vers la conception |

## Constats

- Homonymie « phase » : la phase de programme est distincte des phases de guidage cyclique d'un mouvement (PHC-20261026) ; précisé dans la conception et ch04.
- Formulations contraires recherchées (« hors période », « sans programme », « proposition de rattachement ») : annotées ou déjà annotées (D-564, D-566, D-567, D-587, RM-275, D-576). « Rattacher… liste les routines sans programme » (CE-PROG-02) reste compatible.
- Correction de deux renvois internes de la conception (§ 10 pour la condition de franchissement ; PHC-20261026 au lieu de D-446).

## Preuves et tests

- `git diff --check` : aucun défaut.
- Liens Markdown relatifs des fichiers modifiés : 0 lien cassé.
- Identifiants RM-277 à RM-283 et CE-PROG-04/05 : uniques.
- Tests applicatifs : non applicables (documentation seule).

## Hypothèses non démontrées / hors périmètre

- Référentiel des paramètres éligibles (conception § 6) : proposé, à valider par Hermann.
- Écrans CE-PROG-04 et CE-PROG-05 non conçus dans Figma.
- Aucun code ; aucune vérification sur appareil réel applicable.

## À CLARIFIER (conception § 14)

1. Bornes après changement de la période du programme — recommandation : mêmes bornes, confirmation D-577.
2. Ancrage de la répétition, exceptions devenues incompatibles, rang de rotation au changement de planification — recommandations : date d'activation ; conserver et signaler ; le rang continue.
3. Paramètres de format portés par un circuit, cadence, rotation — recommandation : recenser avant l'étape 1, cadence et rotation hors palier.
4. Programme à fin indéterminée — recommandation : fin obligatoire, prolongation facilitée.
5. Validation du référentiel § 6.

## Commit final et état Git

Voir le message de livraison (hash du commit contenant ce rapport, branche poussée, PR ouverte sans fusion).
