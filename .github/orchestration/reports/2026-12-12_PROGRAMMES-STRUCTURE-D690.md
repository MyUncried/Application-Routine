# 2026-12-12 — PROGRAMMES-STRUCTURE-D690 — Sélecteur de structure du programme et date du premier repos

## Mission

- **Identifiant** : PROGRAMMES-STRUCTURE-D690.
- **Objectif** : « Développe le sélecteur de structure du programme (décision D-690 du 12/12/2026). » (Hermann).
- **Méthode** : BMAD — spec du lot `_bmad-output/programmes-structure-d690/spec-programmes-structure-d690.md`, puis développement.

## Branche et commit de départ

- `programmes/structure-d690-20261212`, créée depuis `programmes/lot-4-plan-programme-20261212` = `3165e1a8d` (lots 1 à 4 et recette du 12/12/2026, commitée juste avant).

## Périmètre demandé

Sélecteur de structure (PROG 13d) ; phrase sans conséquence ; carte de période centrée, lignes de 44 (PROG 13c) ; date du premier repos F et du dernier repos, persistées par version ; repos calés sur F ; migration ; plan mis à jour (Q3-1) ; tests ; synchronisation ; rapport ; points iPhone.

## Périmètre traité

Tout le périmètre. **Une seule opération reste en attente** : le retour à « Fin du programme » après avoir choisi une date de dernier repos (Q-D690-1, voir plus bas).

## Constats

- Sources lues sans fusion : branche `docs/programmes-paliers-reconciliation-20261210` (`0345cea5f`) — D-690, D-669 A02, CE-PROG-02-C, calendrier (règle commune) ; Figma PROG 13d et 13c (lecture seule).
- Avant ce lot, les repos étaient comptés depuis l'ancrage de chaque version (`isRestDay`). Placer F par défaut à S + c − r donne exactement le même placement : les programmes existants ne changent pas.
- Migration : chaîne 050 → 052 sur cette lignée ; la nouvelle est la 053, appliquée depuis 52 seulement (M-1, T4).

## Modifications réalisées

**Étape A, commit `96546170a`**
- Domaine (`ProgramStructure.ts`, `programCalendar.ts`, `phaseMutations.ts`) :
  - `RestSetting` reçoit `firstDate`, `lastDate` et `durationUnit` ;
  - `isRestDay` cale les repos sur F et applique la date du dernier repos ;
  - `defaultFirstRest` calcule la valeur par défaut de F ;
  - `restForNewStart` et `settingForNewStart` laissent les repos sur F quand le début change (fin fixe D-673 conservée) ;
  - `restWithFirstDate` fait suivre F par défaut quand la durée ou la récurrence change (C1).
- Migration 053 : F par défaut pour chaque version existante qui a un repos, aucun dernier repos. Les assertions de version des tests passent de 52 à 53.

**Étape B, commit de ce rapport**
- `PlanningPopover` : nouveau mode `centered` (centrage par la mise en page, contenu défilant).
- Carte de période :
  - centrée verticalement ;
  - lignes de 44 ;
  - dimensions des tiroirs regroupées dans `PeriodDrawer.tsx` et partagées avec le sélecteur.
- `ProgramStructureCard.tsx` (nouveau), les 8 lignes de D-690 :
  - tiroirs `PeriodDrawer` ;
  - roues `PlanningWheel` ;
  - calendriers natifs `DateCalendar` ;
  - contrôle segmenté natif `@expo/ui`, `pickerStyle("segmented")` (REWORK06) ;
  - explications grises sous les lignes ;
  - raisons des refus du domaine.
- `ProgramSettingPhrase.tsx` : résumé inchangé, sans la conséquence ; le toucher ouvre le sélecteur ; « Enregistrer » est figé tant que la carte est ouverte.
- Textes FR et EN du sélecteur ; textes de la conséquence retirés.
- Plan directeur annoté (Q3-1 et T1 Ancrage), branche `plan/programmes-paliers-20261210-v2`, commit `9767f8693`, poussé (PR #475 non fusionnée).

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `npx eslint` (programmes, planification, domaine, migrations, textes) : aucune erreur.
- `npx jest -w 2 src/features/programs src/features/planning src/domain src/infrastructure/database src/shared` : 4041 réussis, 7 ignorés, 5 échecs.
  - Les 5 échecs sont antérieurs à ce lot, dans 4 suites : `SqliteSessionRepository`, `mfnPersistence.a12` et `mfnServices.a13` (copies de mouvements, échouent aussi sur `3165e1a8d` sans les changements, vérifié), plus `pre4Story11Controls` (empreinte de `tokens.ts`, fichier non modifié).
- Nouveaux tests :
  - `programCalendar.d690.test.ts`, 14 tests :
    - F par défaut et choisi ;
    - début avancé, puis après F (au milieu d'un repos, le jour d'un repos) ;
    - fin fixe ;
    - dernier repos en intégré, en inséré et après la fin ;
    - calendaire ;
    - choix C1 ;
    - lecture et écriture du réglage.
  - `programCalendar.migration053.test.ts` : depuis 52, repos sans F, version à nouvel ancrage, sans repos, déjà pourvue, idempotence.
  - `ProgramScreens.test.tsx`, 6 tests D-690 (remplacent les 5 tests de la phrase interactive) :
    - ouverture et fermeture, ligne déployée puis refermée, « Enregistrer » figé ;
    - premier et dernier repos au calendrier, récurrence, unité en semaines ;
    - repos insérés et explication « la fin recule de N jours » ;
    - fin fixe et calendaire refusés, avec leur raison ;
    - M8 ;
    - nouveau début après F.

## Hypothèses non démontrées

- Rendu du contrôle segmenté natif dans un tiroir de 48 points, et gris de l'option indisponible (la couleur d'un segment peut être ignorée par iOS). La sélection refusée est rétablie par le domaine et sa raison s'affiche.
- Centrage pendant l'ouverture des tiroirs : la carte doit grandir vers le haut et vers le bas à chaque image, sans saut.

## Synchronisation code / documentation

- **Classe A** : ce lot applique des règles déjà écrites sur la branche de documentation.
- **Classe B** : plan directeur annoté.
- **Classe C** : choix C1 à C5 à présenter ; question Q-D690-1.
- **Classe D** : données, migration, composants.

Détails dans la spec du lot. Aucun document normatif modifié sur cette branche.

## Éléments non traités ou hors périmètre

- **Q-D690-1** : revenir à « Fin du programme » après avoir choisi une date de dernier repos. Recommandation : un bouton texte « Fin du programme » sous le calendrier déployé.
- Les phases restent réglées dans le plan (D-690).
- R12 (recette du matin) : traité par le complément « toujours au moins une phase » ci-dessous.

## Vérifications restant à faire sur iPhone

1. Toucher la phrase de réglage : la carte s'ouvre centrée, avec le voile grisé. Toucher le voile ou la phrase la ferme ; faire défiler la carte ne la ferme pas.
2. Ouvrir et fermer chaque ligne : déploiement fluide, valeur surlignée, centrage qui suit l'ouverture.
3. « Durée de la période » : 7 jours grisés en calendaire. « Type de période » : contrôle segmenté et explication sous la ligne.
4. Repos activé, puis Premier repos et Dernier repos : marges du calendrier identiques à chaque ouverture (comme la carte de période).
5. Récurrence : « Tous les » en noir avant la valeur bleue ; les deux roues ; l'unité convertit la valeur.
6. Placement : explication « la fin recule de N jours » ; « Insérés » refusé en calendaire hors semaines et avec une date de fin fixe, sa raison à la place de l'explication ; rendu gris de l'option.
7. Carte de période : centrée, lignes de 44 ; rien d'autre ne change.
8. « Enregistrer » inchangé tant que l'une des deux cartes est ouverte.
9. Programme existant avec repos : mêmes jours de repos qu'avant la mise à jour (migration 053).

## Fichiers modifiés

- Étape A : `src/domain/programs/{ProgramStructure,programCalendar,phaseMutations}.ts`, `src/domain/programs/__tests__/programCalendar.d690.test.ts`, `src/infrastructure/database/{constants,migrateDatabase}.ts`, `src/infrastructure/database/migrations/migration053.ts`, `src/features/programs/__tests__/programCalendar.migration053.test.ts`, assertions de version de 38 tests, spec du lot.
- Étape B : `src/features/planning/PlanningWheelPopover.tsx`, `src/features/programs/{PeriodDrawer,ProgramSettingPhrase,ProgramSheetScreen,ProgramStructureCard}.tsx`, `src/features/programs/__tests__/ProgramScreens.test.tsx`, `src/shared/i18n/resources/{fr,en}Programs.ts`, spec du lot, ce rapport.

## Complément — toujours au moins une phase (P-1 à P-7)

- **Demande** : réponse de Hermann du 12/12/2026 aux questions R12 (« Oui, phase réelle. Un programme a toujours au moins une phase. » ; carte, premier « + », suppression à deux, migration). Spec mise à jour et commitée avant le modèle (`03f885438`).
- **Modifications** :
  - domaine : `PHASES_EMPTY` remplace `PHASES_SINGLE` ; un nouveau programme naît avec une phase sans nom (`phase-1`) ; le premier « + » coupe la phase unique sur la durée courante (`addFirstPhases` retiré) ; à deux phases, supprimer laisse la restante, avec son nom ; aucun dépassement avec une phase ;
  - migration 054 (depuis 53) : une phase sans nom dans chaque version qui n'en a pas ; calendrier inchangé ;
  - écran : cadre de la phase unique sélectionnable, carte Nom (vide, nom du programme en indication) / Durée du programme grisée / Volume, sans Supprimer ni Terminer ; nom vide → nom du programme partout (cadre, carte, bandeau, dialogues) ; seule la phase ajoutée reçoit « Phase N » ; affichage provisoire du matin retiré.
- **Tests** : domaine (P-1, P-3, P-4, P-5, validation) ; migration 054 (sans phase, avec phases, versions multiples, calendrier identique, idempotence) ; écran (carte de la phase unique, nom qui suit puis renommage sans effet sur le programme, premier « + », suppression à deux avec nom conservé). Migration 050 : attendu mis à jour (054 s'applique ensuite).
- **Non traité** : P-7 et le passage des paliers en Manuel (A10) relèvent du lot 5.
- **iPhone** : toucher le cadre unique (liseré bleu, carte) ; champ Nom vide avec le nom du programme en indication ; Durée grisée ; premier « + » (la première garde le nom du programme, la seconde « Phase 2 ») ; supprimer à deux ; programme existant sans phase : cadre et bandeau du calendrier au nom du programme.

## Recette de l'après-midi (iPhone, tunnel)

- Interrupteur Repos centré (Toggle SwiftUI natif) ; Type de période au-dessus de Durée de la période ; traits retirés au-dessus des segmentés ; « Toutes les » en semaines ; segmentés centrés ; Placement : libellés courts « Intégrés » / « Insérés » (Q-D690-2, B) ; Q-D690-1 livré (bouton « Fin du programme »). Détails et citations : spec du lot, RS1 à RS6.
- Tests : programmes et textes verts ; typage et lint sans erreur.
- iPhone : centrage de l'interrupteur ; segmentés centrés et lisibles ; bouton « Fin du programme » sous le calendrier (place, gris quand inactif).

## Complément — récurrence calée sur les périodes (D-690 mis à jour le 12/12/2026)

- **Objectif** : demande de Hermann du 12/12/2026, « Complément au sélecteur de structure du programme » : rythme des repos Début de période | Personnalisé | Fin de période, N périodes, ordre des lignes, hauteur de la carte, données et migration.
- **Départ** : `178b4ab07` (spec mise à jour avant le code), branche `programmes/structure-d690-20261212`.
- **Sources** : registre D-690, CE-PROG-02-C, calendrier (branche `docs/programmes-paliers-reconciliation-20261210`, `285e3034`, non fusionnée, règles recopiées dans la spec, RP-1 à RP-7) ; Figma PROG 13d `14502:1506` et PROG 13c `14502:1425` (lecture seule).
- **Réalisé** :
  - domaine (S7) : `RestSetting.rhythm` (absent = personnalisé) et `everyPeriods` ; série des repos RP-2 (glissant : depuis le début ; calendaire : depuis le lundi de la semaine du début, CP-1) ; validation RP-4 (repos < période en rythme de période, durée < récurrence en personnalisé seulement, N entier ≥ 1, début de période inséré refusé) ; premier repos, nouveau début et C1 limités au personnalisé ;
  - migration 055 (S8) : repos existants → personnalisé, N = 1, jours inchangés ; idempotente ; depuis 54 seulement (M-1/T4) ; `DATABASE_VERSION` = 55, assertions de version 54 → 55 ;
  - écran (S9) : ordre Durée de la période, Type, Repos, Durée du repos, Récurrence, Premier repos (personnalisé), Dernier repos, Placement ; Récurrence : segmenté natif (même composant, centré, `colorScheme="light"`), « Début de période » grisé en insérés (raison au toucher), roulette native « Toutes les [N] période(s) » (seul le nombre défile) ou roulettes personnalisées ; valeur « En fin de période[, toutes les N périodes] » ou « Tous les » + valeur bleue ; défaut au premier repos activé : 2 jours, fin de période, chaque période ; phrase CP-2 ; carte centrée bornée à écran − 2 × (marge sûre + en-tête 48 + gouttière), défilement interne.
  - Format des autres contrôles inchangé (interrupteur Repos, segmentés existants, textes du Placement, carte de période).
- **Tests** :
  - `programCalendar.rhythm.test.ts` (fin et début, N = 1 et 2, glissant et calendaire, intégré et inséré, changement de durée et de type, dernier repos, validation, lecture) ;
  - `programCalendar.migration055.test.ts` ;
  - `ProgramScreens.test.tsx` (ordre, segmenté, roulette, masquage de Premier repos, refus début inséré et CP-6, hauteur et défilement de la carte ; 4 tests D-690 adaptés au nouveau défaut) ;
  - `tsc` et `eslint` sans erreur ;
  - programmes, planification, domaine, base et partagé : 4064 réussis, 7 ignorés, 5 échecs dans les 4 suites déjà en échec avant le lot (SqliteSessionRepository, mfnPersistence.a12, mfnServices.a13, pre4Story11Controls).
- **Hypothèses et interprétations** : CP-1 à CP-6 (classe C, spec du lot), à présenter à Hermann ; aucune ne bloque.
- **Synchronisation** : A (règles déjà écrites, branche de documentation, aucune modification ici), C (CP-1 à CP-6), D (migration, champs, roulette à préfixe, hauteur de carte) — détail dans la spec.
- **Non traité** : centrage vertical de l'interrupteur Repos (non refait) ; roulette de la durée de la période sans unité jours | semaines (écart antérieur, hors demande).
- **iPhone, à vérifier** :
  - ordre des lignes ;
  - ligne Récurrence ouverte : segmenté à trois options lisible en mode clair et sombre, « Début de période » grisé en insérés ;
  - roulette « Toutes les [N] période(s) » : seul le nombre défile, singulier à 1 ;
  - Premier repos visible en personnalisé seulement ;
  - repos placés en fin et en début de période sur le plan ;
  - carte entière tenant entre l'en-tête et le bas de l'écran, défilement interne, toutes lignes ouvertes ;
  - programme existant avec repos : affiché en personnalisé, mêmes jours.
- **Fichiers** : domaine (`ProgramStructure.ts`, `programCalendar.ts`, `phaseMutations.ts`), base (`migration055.ts`, `migrateDatabase.ts`, `constants.ts`), écran (`ProgramStructureCard.tsx`, `ProgramSettingPhrase.tsx`, `PlanningWheelPopover.tsx`), textes FR/EN, tests (nouveaux et assertions de version), spec du lot, ce rapport.
- **Commit et état Git** : commit qui contient cette section, branche poussée, aucune PR, aucune fusion.

### Recette du soir — Récurrence

- Valeur et phrase : « En fin de 2ᵉ période » / « En début de 2ᵉ période » (ᵉ en exposant typographique) ; chaque période : « En fin de période ».
- Choix du rythme : trois boutons texte au format de « Fin du programme » (bleus ; gris pour l'option en cours, et pour « Début de période » en insérés) à la place du segmenté natif. Autres contrôles inchangés.
- Tests : programmes et textes 235 réussis ; typage et lint sans erreur.
- iPhone : rendu du ᵉ en exposant ; trois boutons sur une ligne, lisibles, sans troncature.
- Correction suivante (« Personnalisé est sélectionné aussi ») : seule l'option en cours en bleu, autres en noir, indisponible en gris. Tests programmes : 157 réussis ; typage et lint sans erreur. iPhone : une seule option bleue dans chaque mode.
- Correction suivante : « Début de période » et « Fin de période » sur deux lignes, centrés. Tests programmes et textes : 235 réussis ; typage et lint sans erreur. iPhone : deux lignes dans la hauteur du bouton (44), sans troncature.
- Correction suivante : « Début de période » disponible en insérés (règle retirée ; placement C-7 : r jours ajoutés avant chaque N-ième période, la fin recule) ; choix du rythme au format du segmenté natif du Placement, libellés sur une ligne. Tests programmes, domaine et textes : 295 réussis ; typage et lint sans erreur. iPhone : libellés du segmenté à trois options entiers (« Début de période », « Fin de période ») ; repos insérés en début de période sur le plan.
- Correction suivante : libellé « Autre » à la place de « Personnalisé » dans le segmenté (choix de Hermann). Tests programmes et textes : 235 réussis ; typage et lint sans erreur. iPhone : les trois libellés entiers dans la largeur de la carte.
- Correction suivante : les trois segmentés en taille native minimale (controlSize mini). Tests programmes : 157 réussis ; typage et lint sans erreur. iPhone (après rechargement complet de l'app) : « Début de période | Autre | Fin de période » entiers dans la carte ; Type de période et Placement lisibles.
- Correction suivante : Récurrence en segmenté sur mesure (exception explicite de Hermann à la priorité des primitives natives), au format du segmenté natif, libellés sur deux lignes. Tests programmes et textes : 235 réussis ; typage et lint sans erreur. iPhone : ressemblance avec les segmentés Type de période et Placement (piste, pastille, taille du texte), glissement de la pastille, libellés entiers.
- Correction suivante : segmenté sur mesure validé par Hermann ; ordre Début de période, Fin de période, Personnalisé ; libellé « Personnalisé » rétabli. Tests programmes et textes : 235 réussis ; typage et lint sans erreur. iPhone : ordre et libellés.
- Corrections suivantes : haut de la carte fixe après l'ouverture ; durée de la période en jours | semaines ; options du repos en tiroir ; « Fréquence » à la place de « Récurrence ». Tests programmes, planification, domaine et textes : 528 réussis, 1 ignoré ; typage et lint sans erreur. iPhone : haut immobile en changeant d'option ou en ouvrant une ligne ; roues jours | semaines ; tiroir des options à l'activation et à la désactivation de Repos.
- Correction suivante (option A, choix de Hermann) : la carte garde son haut tant qu'elle tient ; elle remonte seulement quand elle atteindrait le bas, et ne défile qu'une fois toute la hauteur entre l'en-tête et le bas occupée. Tests planification et programmes réussis ; typage et lint sans erreur. iPhone : ouvrir Fréquence, Premier repos ou Dernier repos — la carte remonte sans défiler tant qu'elle tient.
- Correction suivante (essai) : valeur de la ligne Fréquence « Fin de période, 1 fois sur N » (« Fin de période » pour 1). Tests programmes et textes : 237 réussis ; typage et lint sans erreur. iPhone : débordement de la valeur sur la ligne.
- Correction suivante : formulation « Fin de période, 1 fois sur N » validée par Hermann ; « Chaque fin de période » / « Chaque début de période » pour N = 1 ; ligne Premier repos en tiroir au changement d'option. Tests programmes et textes : 237 réussis ; typage et lint sans erreur. iPhone : la carte s'étend lentement en passant en Personnalisé et se replie lentement en le quittant.

## Commit final et état Git

Voir le commit qui contient ce rapport sur `programmes/structure-d690-20261212` (poussé, aucune PR, aucune fusion).

Complément phase unique : commit qui contient cette section, sur la même branche (poussé, aucune PR, aucune fusion). Tests du complément : `tsc` et `eslint` sans erreur ; programmes, planification, domaine, base et partagé : 4045 réussis, 7 ignorés, 5 échecs antérieurs (les mêmes qu'à l'étape B). Reste de `src/features` : 10 suites en échec hors programmes (séances, exécution, activités) ; 4 d'entre elles vérifiées en échec identique sans les changements, les 6 autres non revérifiées.
