# PROGRAMMES — couleurs des phases par thème (D-694, 13/12/2026)

## Identifiant et objectif

`PROGRAMMES-COULEURS-PHASES-D694` : demande de Hermann du 13/12/2026, « Développement — couleurs des phases par thème (D-694) », sur des écrans déjà développés. Méthode : BMAD. La demande est recopiée textuellement dans la spec du lot (`_bmad-output/programmes-vues-descriptives/spec-programmes-vues-descriptives.md`, section « D-694 »).

## Branche et commit de départ

`programmes/vues-descriptives-20261213`, `257fd444a`, arbre propre, synchronisé avec origin.

## Périmètre demandé et traité

| Point de la demande | Statut |
|---|---|
| 1. Thème du programme, Doux par défaut, persisté ; 9 thèmes × 6 couleurs ; attribution par rang avec reprise après 6 ; texte au meilleur contraste ; source unique | Traité |
| 2. Ligne « Thème de couleurs » en dernière ligne de la carte de période (PROG 13e), tiroir des 9 thèmes, nom bleu et coche, application immédiate ; pas de ligne dans la carte de structure | Traité |
| 3. Rendu : frise au jour, calendrier (bandes et hachures), liste (première ligne des cartes de semaine), tableau (en-tête de carte de phase) ; phase sélectionnée inchangée | Traité |
| 4. Carte du catalogue (PROG 7) : barre de progression et ligne des compteurs retirées ; frise proportionnelle, 42 de haut, minimum 6 ; triangle d'aujourd'hui ; abrégé, tronqué, masqué ; légende | Traité. La carte n'avait déjà plus de barre de progression dans le code ; la ligne « N planifications · N séances » est retirée (carte et choix du programme dans la planification, même composant). |
| 5. Tests demandés | Traités (voir ci-dessous) |

Q-CAL1 (pastilles du calendrier, « … » ou « +N ») reste ouverte, hors de cette demande.

## Constats

- La couleur d'une phase n'existait pas ; les écrans utilisaient un gris unique (`MONTH_BAND`, fond des cadres).
- La carte du catalogue avait une hauteur fixe de 90 et lisait seulement le programme et ses compteurs : les phases n'étaient pas chargées.
- Sur un système de fichiers insensible à la casse, `programCardFrieze.ts` et `ProgramCardFrieze.tsx` entraient en conflit pour TypeScript : la mise en page pure s'appelle `cardFriezeLayout.ts`.

## Modifications réalisées

- **Modèle** : `src/domain/programs/phaseThemes.ts` (nouveau) — thèmes, `phaseColor`, `phaseColorMap` (source unique, utilisée par tous les écrans), `phaseTextTone` / `phaseTextColor` (contraste WCAG, texte `#141414` ou blanc), `phaseDarkColor` (hachures). `Program.phaseTheme`, brouillon, duplication.
- **Persistance** : migration 057 (`programs.phase_theme`, défaut `DOUX`, CHECK des 9 valeurs, idempotente), `DATABASE_VERSION = 57`, `SqliteProgramRepository`, `ProgramService` (création, modification).
- **Carte de période** : `PhaseThemePicker.tsx` (nouveau : pastilles, liste) ; `ProgramSheetScreen.tsx` (ligne `THEME`, tiroir, comparaison du brouillon, couleurs passées au plan).
- **Rendu** : `ProgramPlan.tsx` (frise au jour, calendrier), `ProgramPlanDescriptive.tsx` (liste, tableau).
- **Catalogue** : `ProgramCardFrieze.tsx` et `cardFriezeLayout.ts` (nouveaux), `ProgramCatalogue.tsx` (frise à la place des compteurs, carte sans hauteur fixe), `ProgramService.listSummaries` (`phases` : structure du programme, nom, début, durée, couleur), `programPresentation.phaseDurationText`, `ProgramChoiceSheet.tsx` (libellé VoiceOver sans compteurs).
- **i18n** : noms des thèmes, libellé de la ligne, durées de la frise (fr, en).

## Preuves et tests

Nouveaux tests :

- `src/domain/programs/__tests__/phaseThemes.test.ts` : valeurs des thèmes, attribution par rang, reprise à la 7e phase, redistribution après suppression, ajout et déplacement ; choix du texte (seule `#8166CD` en blanc) ; hachures (`#E8D2BC` → à ±4 de `#9C7A5B`).
- `src/features/programs/__tests__/phaseTheme.persistence.test.ts` : migration 057 depuis 56 (Doux, CHECK, idempotence, version 57) ; Doux par défaut, thème enregistré, relu, modifié, conservé ; phases et couleurs des cartes du catalogue.
- `src/features/programs/__tests__/cardFriezeLayout.test.ts` : largeurs proportionnelles, minimum 6, frise dans la largeur ; durée entière, abrégée, nom tronqué, texte masqué ; légende ; position d'aujourd'hui.
- `ProgramScreens.test.tsx` : ligne « Thème de couleurs » (pastilles, tiroir, 9 thèmes, coche et nom bleu, application immédiate, enregistrement) ; carte du catalogue (frise colorée, durée, triangle, pas de légende, plus de compteurs).

Tests mis à jour : attentes de version 56 → 57 (comme pour chaque migration), jeux de données `Program` / `ProgramSummary`, duplication (thème repris).

Vérifications :

- `npx tsc --noEmit` (hors `.expo/`, fichier généré par Metro) : propre.
- `npx eslint src/features/programs src/domain/programs src/infrastructure/database src/features/planning src/shared/i18n` : propre.
- `npx jest -w 2 src/domain src/features/programs src/features/planning src/shared/i18n src/infrastructure/database src/features/sessions` : 451 suites, 6 210 tests ; 6 139 réussis, 47 ignorés, 24 en échec (13 suites), tous dans les séances, les activités et la persistance des séances, aucun dans les programmes, la planification ou l'i18n.
- Fichiers des programmes concernés seuls (nouveaux et mis à jour : `phaseThemes`, `cardFriezeLayout`, `phaseTheme.persistence`, `ProgramScreens`, `ProgramService`) : 5 suites, 88 tests, tous réussis ; puis test D-694 de la carte de période réussi.

**Échecs préexistants, hors de cette mission.** Comparaison au commit de départ `257fd444a`, dans un worktree temporaire (supprimé ensuite), sur `src/features/sessions src/infrastructure/database src/features/activities` avec `--json` : 27 échecs au départ, 26 après mes changements, sur 3 958 tests. Liste identique, à un test près : « Demande de Hermann du 29/10/2026 — toucher d'une carte « Paramètres à compléter » … », qui échoue seulement au départ (instable). Exemples : `resolveRailLinks`, `CompositionScreen`, `ExerciseScreen` PRE-7, `PRE-7 A1.2/A1.3`, `SqliteSessionRepository PRE-3`. Aucun n'est corrigé ici.

## Hypothèses non démontrées

- Les largeurs de texte de la frise du catalogue sont estimées (pas de mesure native), comme pour la frise au jour. Le seuil exact de passage à l'abrégé, au tronqué et au masqué se vérifie sur iPhone.
- Formule des hachures (même teinte, saturation × 0,55, luminosité − 20 points) : calée sur l'unique exemple de PROG 21.

## Éléments non corrigés ou hors périmètre

- Registre D-694 sur `docs/programmes-paliers-reconciliation-20261210` (`6bacc88f8`) : porte encore « À venir : thème par défaut (Doux proposé) » et « en conception ; aucun développement avant arrêt des thèmes ». Hermann a indiqué que les sources sont à jour : écart signalé, aucun patch préparé.
- Patch documentaire existant (`doc-d633-calendrier-prog21-20261213.patch`) : la tête de la branche de documentation n'a pas bougé (`6bacc88f8`) ; non régénéré.
- Q-CAL1 : en attente de Hermann.

## Vérifications restant à faire sur iPhone

1. Carte de période : ligne « Thème de couleurs » en dernier, pastilles, tiroir des 9 thèmes, coche et nom bleus, changement immédiat des couleurs.
2. Frise au jour : cadres colorés ; phase sélectionnée en bleu clair. La phase unique est colorée (PROG 13e la montre grise).
3. Calendrier : bandes colorées, hachures foncées ton sur ton.
4. Liste : première ligne des cartes de semaine colorée, intertitre inchangé. Tableau : en-tête de carte coloré.
5. Catalogue : frise, triangle d'aujourd'hui, durées abrégées, noms tronqués ou masqués, légende ; hauteur de la carte et actions glissées (hauteur non fixe désormais).
6. Texte blanc sur la 6e couleur de Violet.

## Synchronisation code / documentation

Classe B (D-694) pour le comportement ; classe D pour la migration 057, `ProgramSummary.phases` et la hauteur de carte. Documents : aucun modifié (sources déclarées à jour par Hermann) ; écart du registre signalé ci-dessus. Détail dans la spec du lot.

## Fichiers modifiés

Voir `git show --stat` du commit final. Nouveaux : `phaseThemes.ts`, `migration057.ts`, `PhaseThemePicker.tsx`, `ProgramCardFrieze.tsx`, `cardFriezeLayout.ts` et trois fichiers de test.

## Commit final et état Git

Commit de livraison de ce rapport : voir le message final de la mission (hash communiqué). Branche poussée sur `origin/programmes/vues-descriptives-20261213`.
