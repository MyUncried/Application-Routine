# 2026-12-10 — PROGRAMMES-CORRECTIONS-REVUE — Corrections déterministes et arbitrages issus de la revue indépendante

## Mission

- **Identifiant** : PROGRAMMES-CORRECTIONS-REVUE.
- **Objectif** :
  - appliquer, sans nouvel arbitrage, les corrections déterministes de la revue indépendante de ChatGPT (`.github/orchestration/reports/2026-12-10_PROGRAMMES-PHASES-PALIERS-REVUE-INDEPENDANTE.md`, commit `75bd7c10`, branche `docs/revue-independante-programmes-20261210`) ;
  - regrouper en une seule liste les arbitrages restant à rendre par Hermann.
- **Demande** : Hermann, 10/12/2026 (« Oui » aux deux actions ; la liste intègre les cinq questions sur les paliers posées précédemment).
- **Branche** : `docs/programmes-corrections-revue-20261210`, depuis `main` = `a0ce3267`.
- **Type** : documentation seule. Aucun fichier applicatif, aucune modification de Figma.

## Périmètre

- **Traité** : constats B01, B02, I01 (en partie), I07 (INDEX), M01 ; liens de plage de décisions encore bornés à D-633 dans les chapitres 05 et 06.
- **Non traité** : il dépend d'arbitrages ou de sources indisponibles.
  - B03, B04, B06, I02, I03, I06 : règles temporelles et de restitution, à compléter après les arbitrages ci-dessous.
  - B05 : réconciliation de la PR #464.
  - I04 : règle D-634 déjà écrite ; recette sur appareil.
  - I05 : besoins de données, à reprendre après les arbitrages.
  - Figma PROG 18 : texte à corriger, non autorisé dans cette mission.
  - Concordance avec le Word v1.3 : fichier non disponible.

## Méthode

Chaque formulation contraire à D-633, D-635 ou D-668 est annotée entre crochets, avec la date et le constat de la revue. Le texte d'origine est conservé. Aucune règle nouvelle n'est créée : les annotations reprennent D-633, D-635 et D-668. Le contrat cible de l'écran du programme est consolidé à partir de D-633, D-634, D-635 et D-668 seulement, et les points non arbitrés y sont marqués « à compléter ».

## Tableau des constats

| Constat | État | Preuve (fichier et ligne, à `main` `a0ce3267`) |
|---|---|---|
| B01 — ancienne modale, jour de référence, périodicité | **Corrigé** | Annotation B01 dans : ch03 l.737, 739 ; ch04 l.674 ; ch06 l.3658, 3660 ; ch08 l.1055, 1057 ; ch09 l.1615 ; ch10 l.2848 ; ch11 l.670 ; ch12 l.2166 ; ch13 l.6495, 6497 ; DSF Programmes l.47, 49 ; PRODUCT l.659, 661 ; catalogue l.132 ; registre D-631 l.3571, D-632 l.3582. |
| B02 — bornes de routine liées aux phases | **Corrigé (doc)** ; Figma PROG 18 **restant** | Annotation B02 dans : ch04 l.672 ; ch08 l.1057 ; ch09 l.1613 ; catalogue l.130 ; registre D-629 l.3549. Précision dans ch12 l.2164. Figma 14171:25857 non modifié. |
| B03 — calendrier des repos | **Restant à arbitrer** | A02, A03, A04. |
| B04 — mutations de phase | **Restant à arbitrer** | A05, A06, A10. |
| B05 — réconciliation PR #464 | **Restant** | P1, P2, P3, A08, A09, puis réconciliation décision par décision. |
| B06 — fin ferme, brouillon | **Restant à arbitrer** | A01, A07. |
| I01 — CE-PROG-02 en parallèle du nouveau contrat | **Corrigé en partie** | CE-PROG-02 annoté (ch13 l.6407, 6408, 6410). Nouveau contrat consolidé « CE-PROG-02-C » ajouté après D-668 dans ch13. Catalogue l.68 et 72 annotés. Les conditions d'activation d'« Enregistrer » restent à compléter. |
| I02, I03 — agrégats, navigation | **Restant à arbitrer** | A12 ; navigation à compléter dans CE-PROG-02-C. |
| I04 — D-634 | **Non applicable ici** | Règle présente ; reprise dans CE-PROG-02-C ; vérification sur appareil. |
| I05 — modèle de données | **Restant** | À reprendre après les arbitrages. |
| I06 — paliers : comptage, suppression des phases, retour | **Restant à arbitrer** | A08, A09, A10. |
| I07 — historique et statuts | **Corrigé en partie** | INDEX l.194 ; ch05 l.585, 587 (statuts clos par D-633 et D-668) ; registre D-630 l.3560, D-631 l.3573. |
| I08 — confirmation de fin anticipée | **Restant** | Lié à A07. |
| M01 — anciennes références Figma | **Corrigé** | Annotation dans : ch06 l.3658 ; ch13 l.6497 ; DSF Programmes l.47 ; registre D-632 l.3585. |
| Liens « D-628 à D-633 » | **Corrigé** | ch05, ch06 : liens étendus à D-635 et D-668. |
| Word v1.3 | **Non vérifiable** | Fichier hors dépôt. |

## Arbitrages à rendre — liste unique

Cette liste regroupe les douze arbitrages de la revue (A01 à A12) et les cinq questions sur les paliers posées le 10/12. Les questions 4 et 5 sont fusionnées avec A08 et A09 ; les questions 1 à 3 deviennent P1 à P3. Les options et recommandations détaillées sont au § 6 de la revue.

**Dates et calendrier** (lots 1 et 3)

| ID | Question | Recommandation |
|---|---|---|
| A01 | Date de fin du programme : recalculable (une échéance ferme se marque explicitement) ou toujours ferme ? | Recalculable, échéance ferme explicite, jamais de report silencieux |
| A02 | Premier repos : à la fin du premier intervalle (durée < cadence), ou possible dès le début ? | À la fin du premier intervalle |
| A03 | Repos inséré : à sa date de récurrence, ou seulement à une borne de période ? | À la date de récurrence, alignement des phases garanti par une règle explicite |
| A05 | Ajout de phase impossible (programme trop court) : action désactivée, ou extension proposée ? | Désactivée, avec invitation à allonger le programme |
| A06 | Calendaire, début en milieu de semaine : début aligné sur la semaine, ou première période partielle ? | Première période partielle |
| A07 | « Terminer la phase » avec un brouillon non enregistré : demander Enregistrer / Annuler, ou désactiver l'action ? | Demander Enregistrer / Annuler |

**Paliers** (lot 5)

| ID | Question | Recommandation |
|---|---|---|
| A04 | Palier temporel pendant un repos : continue en intégré et suspendu en inséré, ou toujours calendaire ? | Continue en intégré, suspendu en inséré ; passage appliqué à la reprise |
| A08 | Retour arrière sur un palier (ORC-10) | Pas dans le premier lot |
| A09 | Nature « Durée » en jours ou semaines, ou en semaines seulement ? Comptage « après N » : créneaux complétés ou séances complétées ? Les partielles, arrêtées, manquées et supprimées sont exclues. | Jours ou semaines ; N créneaux complétés |
| A10 | Suppression des phases avec des paliers « À la transition » : conversion en Manuel, ou suppression refusée ? | Conversion en Manuel avec information, comme le détachement |
| P1 | Planification par palier : les jours ou la fréquence peuvent-ils changer d'un palier à l'autre (D-652) ? | Oui, dans un second lot ; le premier lot ne fait varier que les paramètres d'exécution |
| P2 | Référentiel des paramètres éligibles (D-666), valeurs explicites prioritaires (D-653), flèches ▲▼ (D-654) | À garder tels quels |
| P3 | Démarrage différé d'une routine (à la fin d'une autre routine ou au passage d'un palier) | Non, contraire à « dates comprises dans le programme » |

**Bornage et restitution** (lots 2 et 4)

| ID | Question | Recommandation |
|---|---|---|
| A11 | D-635 O1, O2, O3, O6 | Propositions de la matrice : confirmation avec le nombre de retraits ; dates bornées dans l'éditeur ; même séance de référence le même jour ; « Ajuster les dates » / « Annuler » |
| A12 | « Réalisées » : séances complétées seulement, ou partielles incluses ? | D'abord reprendre la convention existante de l'Agenda (RM-276) ; à défaut, complétées seulement |

## Preuves et tests

- Script d'annotation idempotent : une seconde exécution applique 0 modification.
- `git diff --stat` : documents uniquement.
- Aucun test applicable (documentation seule).

## Hypothèses non démontrées / vérifications sur appareil

- Aucune vérification sur appareil n'est applicable à cette mission.

## Fichiers modifiés

Les chapitres 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, `DSF-PROGRAMMES-2026-11-23.md`, `PRODUCT.md`, `INDEX.md`, `KODJO-Programme-catalogue-creation-configuration-2026-11-20.md` et ce rapport.

## Commit final et état Git

Voir le message de livraison (commit et PR vers `main`).

## Complément du 10/12/2026 — arbitrages rendus (D-669)

- Réponse de Hermann : toutes les recommandations acceptées ; P3, après explication, option A (pas dans le premier lot).
- Enregistrement : D-669 dans le registre (D-669 était libre sur toutes les branches) ; ligne INDEX.
- Propagation aux chapitres dépendants : avec la spécification des règles de calcul des repos et des phases (B03, B04), étape suivante.
- Aucun test applicable.
