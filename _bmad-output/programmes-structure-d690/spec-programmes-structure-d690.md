# Programmes — sélecteur de structure et date du premier repos (D-690) — spec du lot

Ouvert le 12/12/2026 sur instruction de Hermann : « Développe le sélecteur de structure du programme (décision D-690 du 12/12/2026). »

- **Branche** : `programmes/structure-d690-20261212`, créée depuis `programmes/lot-4-plan-programme-20261212` = `3165e1a8d` (lots 1 à 4 et recette du 12/12/2026).
- **Sources hors de cette branche** (recopiées ci-dessous, sans fusion) : branche `docs/programmes-paliers-reconciliation-20261210`, commit `0345cea5f` — registre D-690 et D-669 A02 précisé (chapitre 07), contrat CE-PROG-02-C (chapitre 13), `docs/KODJO-Programme-calendrier-repos-phases-2026-12-10.md` (règle commune de placement des repos).
- **Figma** (fichier `G6RY5Ebhgwb4AHIOYDwwvg`, lecture seule, lus le 12/12/2026) : PROG 13d `14489:1425` (structure), PROG 13c `14409:25937` (carte de période revue).
- **Plan directeur** : PR #475, branche `plan/programmes-paliers-20261210-v2` ; Q3-1 corrigé pour les repos (voir § Plan).

## Règles recopiées (normatives)

**D-690 — Structure du programme : sélecteur unique et date du premier repos** (Hermann, 12/12/2026 : « Il faut je pense le même principe de modale pour gérer la structure du programme. À noter qu'il faut pouvoir définir la première date de repos dans le cas d'une récurrence, comme pour la planification. » ; proposition détaillée « Validé »).

- **Sélecteur de structure** : même principe que le sélecteur de période (D-673). La phrase de réglage reste affichée comme résumé ; la toucher ouvre une carte unique posée par-dessus l'écran, centrée verticalement, avec un voile grisé. Lignes : Durée de la période (roues ; 7 jours imposés et grisés en calendaire), Type de période (Glissante | Calendaire) avec une explication grise plus petite (« Comptées à partir du début du programme. » ; « Semaines du calendrier de l'appareil. ») ; Repos (interrupteur) ; si activé : Durée du repos (roues nombre ; jours | semaines), Premier repos (calendrier), Récurrence (« Tous les » en texte normal juste avant la valeur « 10 jours » ; mêmes roues), Dernier repos (calendrier ; « Fin du programme » par défaut), Placement (Intégrés aux périodes | Insérés entre les périodes, explication grise plus petite : « Comptés dans la durée ; la fin ne change pas. » ou « Ajoutés à la durée ; la fin recule de N jours. » ; Insérés grisé en calendaire si la durée n'est pas un multiple de 7 jours, D-632). La ligne touchée se déploie ; fermeture comme D-673 (aucune fermeture n'annule). La phrase reste la synthèse, inchangée, sans la conséquence entre parenthèses.
- **Phases** : hors du sélecteur, réglées dans le plan.
- **Date du premier repos F** : choisie par l'utilisateur ; par défaut fin du premier intervalle compté depuis le début (D-669 A02) ; comprise dans le programme ; les repos suivants tous les c jours à partir de F.
- **Date du dernier repos** : facultative ; par défaut « Fin du programme ». Une date arrête la série : seuls les repos qui commencent au plus tard ce jour-là sont placés ; en inséré, la fin est recalculée. Date ferme : elle ne bouge ni avec le début ni avec la durée ; après la fin, sans effet.
- **Repère des repos** : calés sur F, non plus sur le début. Changer le début ne déplace pas les repos ; si le nouveau début tombe après F, la série garde son rythme et le premier repos devient le premier de la série postérieur au début. Phases et fin suivent le début.
- Remplace en partie D-669 A02 (devient la valeur par défaut), la règle commune de placement des repos, l'arbitrage Q3-1 pour les repos seulement.

**Règle commune de placement** (calendrier, précisée par D-690) : le k-ième repos (k ≥ 0) occupe F + k·c à F + k·c + r − 1 ; F par défaut S + c − r. Position identique en intégré et en inséré ; seule la fin diffère.

**Instructions de Hermann pour ce lot (12/12/2026)**, citées : « Lignes de 44 points. Contrôles segmentés : option sélectionnée à droite. » ; « Carte de période existante : la centrer verticalement et réduire ses lignes à 44 points, comme PROG 13c. Rien d'autre ne change dans ce sélecteur. » ; « fermeture en touchant la ligne ouverte, hors de la carte ou la phrase ; le défilement ne ferme pas ; aucune fermeture n'annule » ; « Données : F et la date du dernier repos sont à persister dans la version de calendrier du programme. Les programmes existants reçoivent F = valeur par défaut et aucun dernier repos. Numérote la migration selon le protocole T4 et l'arbitrage M-1. » ; « D-673 (fin fixe) et D-674 (séances et jours de repos) restent applicables. »

## Choix techniques (classe D)

- **Données** : `RestSetting` reçoit `firstDate` (F, obligatoire) et `lastDate` (facultative ; absente : « Fin du programme »), et `durationUnit` (« jours | semaines » de la durée du repos, comme `cadenceUnit` ; absente : jours). Le tout reste dans `program_calendar_versions.setting_json` : aucune colonne nouvelle.
- **Migration 053** (T4, M-1 : chaîne linéaire après 052, appliquée depuis 52 seulement) : pour chaque version dont le repos n'a pas de `firstDate`, `firstDate = anchor_date + cadence − durée`, sans `lastDate`. Placement identique à avant (S + k·c − r = F + (k−1)·c). Idempotente ; un échec laisse `user_version` à 52.
- **Calcul** (`isRestDay`) : repos si `F ≤ j`, `(j − F) mod c < r` et, si `lastDate`, début du repos `≤ lastDate`. L'ancrage de la version ne sert plus aux repos (phases, fraction calendaire et fin le gardent).
- **Nouveau début** (`settingForNewStart`) : F conservé ; si le nouveau début dépasse F, F devient F + ⌈(S − F)/c⌉·c (premier repos de la série qui commence au plus tôt au début — un repos commencé avant le début n'est pas gardé). `lastDate` jamais modifiée. D-673 : avec une fin fixe, la durée est recalculée avec les nouveaux repos.
- **Carte centrée** : `PlanningPopover` reçoit un mode centré (mise en page flexible : le centrage suit l'ouverture des tiroirs à chaque image, sans mesure) ; contenu défilant si la carte dépasse l'écran.

## Choix à présenter à Hermann (C)

| # | Choix | Raison |
|---|---|---|
| C1 | **F par défaut tant qu'il n'a pas été déplacé** : si F vaut la valeur par défaut (S + c − r) et que la durée du repos ou la récurrence change, F suit la nouvelle valeur par défaut. Une date choisie ne bouge plus. | Sinon, passer de « tous les 10 jours » à « tous les 7 jours » garderait un premier repos calculé pour 10. Aucune donnée ajoutée. |
| C2 | **Segmenté** : la ligne affiche à droite l'option retenue (bleu, comme PROG 13d) ; la toucher déploie un contrôle segmenté natif (`@expo/ui`, REWORK06) sous la ligne. | Lecture de « option sélectionnée à droite » ; PROG 13d ne montre pas l'état ouvert. |
| C3 | **Bornes des calendriers** : Premier repos entre le début et la fin (ou le dernier repos s'il est choisi) ; Dernier repos entre F et la fin. | D-690 : F « comprise dans le programme ». |
| C4 | **Option grisée touchée** (Insérés en calendaire, Calendaire après une séance passée, Insérés avec fin fixe) : sa raison s'affiche à la place de l'explication grise, comme sous la phrase aujourd'hui (A-E2). | Règle existante, déplacée dans la carte. |
| C5 | **Repos activé** : 2 jours tous les 10 jours (exemple de D-633, choix C15 du lot 3), F par défaut, intégrés. | Inchangé depuis le lot 3. |

## À CLARIFIER

- **Q-D690-1 — Revenir à « Fin du programme »** après avoir choisi une date de dernier repos : aucun moyen décrit (D-690, PROG 13d). Recommandation : un bouton texte « Fin du programme » sous le calendrier déployé. [**Arbitré** le 12/12/2026 par Hermann : « Ok ». Livré : bouton texte sous le calendrier du Dernier repos, qui efface la date ; grisé quand la valeur est déjà « Fin du programme ». Classe B (précise D-690).] [Remplacé le 15/12/2026 par D-698 : le dernier repos se règle « À une date | À une échéance » ; « Fin du programme » est l'échéance par défaut, le bouton sous le calendrier est retiré.]

## Plan

Le plan directeur (PR #475, Q3-1, T1 « ancrage par version ») est annoté : pour les repos, Q3-1 est remplacé par D-690 (repos calés sur F) ; phases et fin restent recalées sur le nouveau début.

## Stories

- **S1 — Domaine** : `ProgramStructure.ts` (champs, validation, lecture), `programCalendar.ts` (`isRestDay`, `defaultFirstRest`, `settingForNewStart`), `phaseMutations.ts` (repos activé avec F par défaut, C1). Tests : F par défaut et choisi ; début avant et après F ; dernier repos (avant la fin, après la fin, inséré : fin recalculée) ; intégré et inséré ; calendaire.
- **S2 — Migration 053** et dépôt. Tests : version avec repos sans F, sans repos, déjà migrée ; chaîne depuis 52.
- **S3 — Écran** : `PlanningPopover` centré ; carte de période centrée, lignes de 44 ; phrase sans conséquence, toucher : sélecteur ; `ProgramStructureCard` (lignes, tiroirs `PeriodDrawer`, roues, segmentés, calendriers, interrupteur, explications) ; « Enregistrer » figé pendant la carte (recette R5). Tests d'écran.

## Complément — une phase réelle au moins (Hermann, 12/12/2026)

Réponse de Hermann aux questions de la recette (lot 3, R12), citée :

> « Oui, phase réelle. Un programme a toujours au moins une phase.
> 1. Toucher le cadre le sélectionne et ouvre la carte : Nom (propre à la phase, vide par défaut ; vide = affiche le nom du programme et le suit ; le renommer ne renomme pas le programme), Durée (celle du programme, lecture seule, grisée), Volume. Ni Supprimer ni Terminer la phase.
> 2. Le premier « + » coupe cette phase au milieu : elle garde son nom et la moitié supérieure, la nouvelle phase prend la seconde (même règle que les ajouts suivants).
> 3. Supprimer quand il reste deux phases : la phase restante couvre tout le programme et garde son nom ; les paliers « À la transition de phase » passent en Manuel (A10 inchangé).
> 4. Migration : une phase sans nom par programme qui n'en a pas. « À la transition de phase » n'est proposé qu'à partir de deux phases.
> Mets la spec du lot à jour avant de toucher au modèle. »

Classe **B** (évolution validée) : remplace, dans D-633 (registre, « Phases » : « sans phase, cadre « Sans phase » pleine largeur avec « + » […] supprimer quand il en reste deux revient à « Sans phase » ») et dans M1, M4 du domaine (lot 1), l'état « Sans phase » par une phase unique ; précise A10 (le retour à « Sans phase » devient le retour à une phase). Annotations du registre et de CE-PROG-02-C à porter sur la branche de documentation — **préparé, non appliqué** (pas de fusion).

**Règles (normatives pour ce lot)**

- **P-1 — Toujours au moins une phase.** Un réglage sans phase n'est plus valide (`PHASES_EMPTY`) ; une phase seule l'est. Un nouveau programme naît avec une phase sans nom.
- **P-2 — Nom.** Propre à la phase, vide par défaut. Vide : la phase affiche le nom du programme et le suit (cadre, carte, bandeau du calendrier) ; le renommer ne renomme pas le programme. Règle d'affichage commune à toute phase au nom vide. [Conséquence relevée : après le premier « + », la phase coupée garde son nom vide et continue d'afficher le nom du programme ; la nouvelle reçoit « Phase 2 » (choix C19 du lot 3, seule la phase ajoutée est nommée).]
- **P-3 — Phase unique.** Toucher son cadre la sélectionne et ouvre sa carte : Nom (champ, nom du programme en indication), Durée (celle du programme, lecture seule, grisée), Volume. Ni Supprimer ni Terminer la phase. Sa durée enregistrée est sans effet : la dernière phase s'étend jusqu'à la fin (P3) ; aucun dépassement n'est signalé avec une seule phase.
- **P-4 — Premier « + ».** Coupe la phase unique au milieu, sur la durée courante du programme en périodes entières : elle garde son nom, son identité et la moitié supérieure ; la nouvelle prend la seconde (règle de M2, P5). Programme de moins de 2 périodes : « + » indisponible (A05, inchangé).
- **P-5 — Supprimer à deux phases.** La phase restante couvre tout le programme et garde son nom et son identité (règle générale de M3 : la durée de la supprimée lui revient ; dernière phase jusqu'à la fin). Une phase passée ou en cours ne se supprime pas (M5, inchangé). Paliers « À la transition de phase » → Manuel (A10) : lot 5.
- **P-6 — Migration 054** (M-1, T4 : après 053, depuis 53 seulement) : toute version dont le réglage n'a aucune phase reçoit une phase sans nom, d'identité fixe `phase-1` (identique dans toutes les versions du programme, ce qui garde la continuité de la marche), de durée max(1, ⌊L / période⌋). Calendrier inchangé hors attribution des jours à cette phase.
- **P-7 — Paliers** : « À la transition de phase » n'est proposé qu'à partir de deux phases (lot 5 ; à reporter dans le plan du lot 5 avant son développement).

**Stories complémentaires**

- **S4 — Domaine** : `validateCalendarSetting` (`PHASES_EMPTY`, phase seule valide), `initialCalendarSetting` (une phase), `addPhase` (coupe de la phase unique), `removePhase` (à deux phases, fusion générale), `addFirstPhases` retiré, dépassement nul avec une phase. Tests.
- **S5 — Migration 054.** Tests : version sans phase, avec phases, plusieurs versions d'un programme.
- **S6 — Écran** : cadre de la phase unique sélectionnable (« + » à droite) ; carte de la phase unique (Nom, Durée grisée, Volume) ; nom vide → nom du programme partout (cadre, carte, bandeau du calendrier) ; seules les phases ajoutées reçoivent « Phase N ». Retrait de l'affichage provisoire de la recette (R12 : cadre et bandeau au nom du programme sans phase). Tests.

## Recette du 12/12/2026 (après-midi, iPhone)

Demandes de Hermann, citées :

| # | Demande | Traitement |
|---|---|---|
| RS1 | « Centrer verticalement l'interrupteur » | Repos : interrupteur SwiftUI natif (`Toggle`, `labelsHidden`, dimensionné par son contenu) sur iOS ; le `Switch` React Native gardait un cadre plus petit que l'interrupteur d'iOS 26. Classe D. |
| RS2 | « Mettre les boutons d'option de placement sur deux lignes » | Q-D690-2 : le contrôle segmenté natif ne passe pas à la ligne. Options présentées : A deux lignes à coche, **B libellés courts dans le segmenté**, C segmenté redessiné. **Arbitré** (Hermann, 12/12/2026 : « B. ») : segmenté natif conservé, options « Intégrés » / « Insérés » ; la ligne Placement et la phrase gardent les libellés complets, l'explication grise donne le sens. Classe B (rendu du contrôle ; libellés de D-690 inchangés sur la ligne). |
| RS3 | « Retirer le trait de séparation qu dessus des boutons d'option segmentés Placement et Type de période » | Tiroirs Type de période et Placement sans trait au-dessus du segmenté. Classe A (rendu). |
| RS5 | « Tous devient Toutes lorsqu'on passe en semaine » | Récurrence : « Toutes les » en semaines (comme la phrase de réglage). Classe A. |
| RS6 | « tu peux centrer horizontalement les deux contrôles segmentés » | Segmentés de Type de période et de Placement centrés dans leur tiroir. Classe D (rendu). |
| RS7 | « Changer les textes : les périodes de repos sont comptées dans la durée du programme, sa date de fin ne change pas / les périodes de repos sont ajoutées à la durée programme, sa date de fin est décalée. » | Explications du Placement remplacées : « Les périodes de repos sont comptées dans la durée du programme, sa date de fin ne change pas. » / « Les périodes de repos sont ajoutées à la durée du programme, sa date de fin est décalée. » (majuscule initiale, point final, « du » ajouté devant « programme »). Le nombre de jours n'est plus affiché. Classe B (remplace les explications de D-690 « Comptés dans la durée ; la fin ne change pas. » / « Ajoutés à la durée ; la fin recule de N jours. » ; annotation de la branche de documentation **préparée, non appliquée**). |
| RS9 | « C'était très bien avant, je n'ai pas demandé à changer cela alors n'y touche pas » ; « Tu as changé le style des deux contrôles et du boutons repos lorsqu'il n'est pas actif » | RS8 annulé (option indisponible de nouveau grisée). RS1 annulé : interrupteur React Native d'origine rétabli ; le centrage vertical de l'interrupteur reste à faire sans changer de composant. Segmentés : centrés (RS6), sans autre changement. |
| RS10 | « STOP […] tu me remets la modale comme elle était avant que je ne te demande de changer les textes. » | Code de l'écran remis à l'état de `07bf7ef1a` (RS7, RS8, RS9 annulés dans le code ; leurs lignes restent ici pour la trace). |
| RS11 | « Ok, maintenant le texte que je t'ai demandé de changer » | RS7 réappliqué seul (même contenu que `06d6d3cb7`) ; segmentés en mode clair (`85a776929`, cause du manque de contraste : iPhone en mode sombre). |
| RS4 | « Mettre Type de période au dessus du Durée de période » | Ordre : Type de période, puis Durée de la période. Classe B (précise l'ordre de D-690 et CE-PROG-02-C ; annotation de la branche de documentation **préparée, non appliquée** : « [Précisé le 12/12/2026 par Hermann : Type de période avant Durée de la période.] »). |

## Complément — récurrence calée sur les périodes (Hermann, 12/12/2026, D-690 mis à jour)

Sources : registre D-690 (« Sélecteur de structure », « Repos calés sur les périodes »), calendrier (« Règle commune », précision du 12/12/2026), CE-PROG-02-C — branche `docs/programmes-paliers-reconciliation-20261210`, commit `285e3034` (non fusionnée). Figma PROG 13d, carte « Structure du programme » `14502:1506` (segmenté « Rythme des repos », roulette « Toutes les N périodes ») ; PROG 13c, carte « Période du programme » `14502:1425`. Figma définit le rendu ; les règles viennent de la documentation.

Demande de Hermann, citée (extraits) :

> « Ligne ouverte : contrôle segmenté Début de période | Personnalisé | Fin de période (option sélectionnée à droite), roulette dessous.
> Début de période ou Fin de période : roulette « Toutes les [N] périodes » ; seul le chiffre défile, « Toutes les » et « période(s) » sont fixes (singulier pour 1). Valeur affichée : « En fin de période » pour 1, « En fin de période, toutes les 2 périodes » au-delà (idem pour le début).
> Personnalisé : roulette actuelle « Tous les [nombre] [jours | semaines] » ; valeur « Tous les » en texte normal puis « 10 jours » en bleu.
> Par défaut : Fin de période, chaque période. En repos inséré, « Début de période » est grisé. »
> « Fin de période : le repos occupe les r derniers jours de chaque N-ième période ; Début de période : les r premiers jours ; le premier repos tombe dans la N-ième période. Les repos suivent automatiquement un changement de durée ou de type de période. Personnalisé : ligne Premier repos visible (calendrier), règles inchangées […]. La durée du repos reste inférieure à la durée de la période. Dernier repos et Placement s'appliquent aux trois modes, sans changement. »
> « Ordre des lignes : Durée de la période, Type de période (avec son explication), Repos, Durée du repos, Récurrence, Premier repos (Personnalisé seulement), Dernier repos, Placement. »
> « Hauteur de la carte : […] Elle doit tenir dans l'écran, entre l'en-tête et le bas, et défiler à l'intérieur quand son contenu est plus haut. »
> « Persister le mode (début, fin, personnalisé) et N périodes dans la version de calendrier. Les programmes existants et les réglages déjà saisis avec une date passent en Personnalisé. Migration selon T4 et M-1. »

**Règles (normatives pour ce lot)**

- **RP-1 — Rythme** : `PERIOD_END` (fin de période), `PERIOD_START` (début de période) ou `CUSTOM` (personnalisé), avec N ≥ 1 périodes (`everyPeriods`). Défaut à l'activation du repos : fin de période, chaque période, 2 jours (durée par défaut inchangée, C5).
- **RP-2 — Placement calé sur les périodes** (p = durée de la période, r = durée du repos ; B = début du programme en glissant, lundi de sa semaine en calendaire, voir CP-1) :
  - intégré, fin de période : r derniers jours de chaque N-ième période — premier repos B + N·p − r, puis tous les N·p jours ;
  - intégré, début de période : r premiers jours de chaque N-ième période — premier repos B + (N − 1)·p, puis tous les N·p jours ;
  - inséré, fin de période : r jours ajoutés après chaque N-ième période (périodes comptées en jours actifs) — premier repos B + N·p, puis tous les N·p + r jours ;
  - inséré, début de période : indisponible (grisé ; refusé avec sa raison).
  Calculé à chaque lecture depuis le réglage : les repos suivent un changement de durée, de type de période ou de début. Dernier repos : inchangé (seuls les repos qui commencent au plus tard ce jour-là).
- **RP-3 — Personnalisé** : règles D-690 inchangées (premier repos F, récurrence libre ; F non déplacé par un changement de début).
- **RP-4 — Durée du repos < durée de la période** dans les rythmes calés sur les périodes (refus avec raison sinon ; la roue de la durée du repos est bornée). En personnalisé : durée < récurrence (inchangé).
- **RP-5 — Ordre** : Durée de la période, Type de période, Repos, Durée du repos, Récurrence, Premier repos (personnalisé), Dernier repos, Placement. [Remplace RS4 de la recette, « Type de période au-dessus de Durée ».]
- **RP-6 — Hauteur** : la carte tient dans l'écran, sous l'en-tête et au-dessus du bas, et défile à l'intérieur. Centrage inchangé : hauteur maximale symétrique (écran − 2 × (marge du haut + en-tête + marge)).
- **RP-7 — Données, migration 055** (T4, M-1 : depuis 54 seulement) : `rhythm` et `everyPeriods` dans `rest` de chaque version ; tout repos existant passe en `CUSTOM` (N = 1). Lecture : `rhythm` absent = `CUSTOM`.

**Choix (classe C, à présenter ; appliqués sans bloquer)**

| # | Point non écrit | Choix appliqué |
|---|---|---|
| CP-1 | Périodes calendaires : la première semaine partielle compte-t-elle comme période 1 ? | Oui : les périodes sont les semaines de l'appareil depuis celle du début (comme la fraction initiale rattachée à la première phase, P4). Un repos de cette semaine tombé avant le début n'est pas placé. |
| CP-2 | Phrase de réglage en fin/début de période (la phrase de D-633 ne prévoit que « tous les [10] [jours] ») | « avec [2] jours de repos en fin de période[, toutes les [2] périodes], [intégrés …] » (mêmes mots que la valeur de la ligne). |
| CP-3 | RP-4 et D-632 en calendaire : un repos inséré doit durer des semaines entières (≥ 7 j) mais rester < 7 j | Insérés indisponible en calendaire avec un rythme calé sur les périodes (raison D-632 existante) ; disponible en personnalisé. |
| CP-4 | Passage de Personnalisé à un rythme de période puis retour | Les valeurs personnalisées (récurrence, premier repos) sont conservées et retrouvées ; en revenant à Personnalisé sans date, premier repos par défaut. |
| CP-5 | Roulette « Toutes les N périodes » | N de 1 à 12. |
| CP-6 | Durée de la période réduite sous la durée du repos (rythme de période) | Refusée, avec sa raison. |

**Stories**

- **S7 — Domaine** : `RestSetting.rhythm` et `everyPeriods`, lecture, validation (RP-4, inséré + début) ; `isRestDay` (RP-2) ; F, nouveau début et C1 limités au personnalisé. Tests : fin et début, N = 1 et N > 1, glissant et calendaire, intégré et inséré, changement de durée et de type de période, dernier repos.
- **S8 — Migration 055.** Tests : repos existants → personnalisé ; sans repos ; idempotence ; chaîne depuis 54.
- **S9 — Écran** : ordre RP-5 ; ligne Récurrence (segmenté natif, roulette « Toutes les [N] période(s) » ou roulette personnalisée) ; Premier repos en personnalisé seulement ; phrase CP-2 ; hauteur RP-6. Format des contrôles existants inchangé (segmenté natif, interrupteur, textes du Placement de la recette RS7). Tests.

## PRESERVE

Calendrier versionné, marche chronologique, phases (fraction calendaire, dernière phase jusqu'à E), fin fixe (D-673), séances et jours de repos (D-674), plan du programme (lot 4), carte de période (hors centrage et hauteur des lignes), recette du 12/12/2026.

## Synchronisation code et documentation

- **Classe A** : sélecteur de structure, phrase sans conséquence, date du premier et du dernier repos, repos calés sur F, carte de période centrée (registre D-690 et D-669 A02 précisé, CE-PROG-02-C « Sélecteur de période » et « Sélecteur de structure », calendrier « Règle commune » — branche `docs/programmes-paliers-reconciliation-20261210`, `0345cea5f`, déjà à jour). Aucun document modifié sur cette branche (pas de fusion).
- **Classe B** : plan directeur annoté (Q3-1 pour les repos, T1 Ancrage) sur `plan/programmes-paliers-20261210-v2` (`9767f8693`, instruction de Hermann : « Cela corrige l'arbitrage Q3-1 pour les repos : mets le plan à jour. »).
- **Classe C** : C1 à C5 (à présenter) ; Q-D690-1 (À CLARIFIER).
- **Classe D** : champs du réglage, migration 053, mode centré de `PlanningPopover`, dimensions partagées des tiroirs.
- **Complément phase unique (P-1 à P-7)** — classe **B** : décision de Hermann du 12/12/2026 citée ci-dessus ; règles recopiées dans cette spec (source normative du lot). Formulations contraires remplacées dans le code (commentaires annotés : `ProgramStructure.ts`, `phaseMutations.ts`, `ProgramPhases.tsx`) et dans la spec du lot 3 (R12 résolu). Registre (D-633 « Sans phase », M4) et CE-PROG-02-C (cadre « Sans phase ») : sur la branche de documentation seulement — annotation à porter, **préparée, non appliquée** (pas de fusion) : « [Remplacé le 12/12/2026 par Hermann : un programme a toujours au moins une phase ; sans phase ajoutée, une phase unique sans nom, qui affiche le nom du programme ; supprimer à deux phases laisse la restante sur tout le programme, avec son nom.] ». Classe **D** : migration 054, identité `phase-1`. P-7 (paliers) : à reporter au plan du lot 5.
- **Complément récurrence calée sur les périodes (RP-1 à RP-7, CP-1 à CP-6)** — classe **A** : règles déjà écrites sur la branche de documentation (registre D-690 mis à jour le 12/12/2026, CE-PROG-02-C, calendrier — `docs/programmes-paliers-reconciliation-20261210`, `285e3034`) ; recopiées ci-dessus ; aucun document modifié ici (pas de fusion). Classe **C** : CP-1 (semaine partielle de début = période 1), CP-2 (formulation de la phrase), CP-3 (Insérés indisponibles en calendaire avec un rythme de période, conséquence de D-632 et RP-4), CP-4 (valeurs conservées d'un mode à l'autre), CP-5 (N de 1 à 12), CP-6 (durée de la période sous la durée du repos refusée, avec raison) — interprétations à présenter à Hermann, aucune ne bloque. Classe **D** : migration 055, champ `rhythm`/`everyPeriods`, `prefix` de colonne de `PlanningWheel`, hauteur maximale explicite du mode centré de `PlanningPopover`. Formulations remplacées annotées dans le code (défaut « 2 jours tous les 10 jours », ordre Type avant Durée, `maxHeight: "100%"`).
- **Recette du 12/12/2026 (soir), Récurrence** — classe **B** (demandes explicites de Hermann) : « Le texte affiché devient "en début/fin de Nè période" (mettre è en exposant selon la convention) » → ligne et phrase « En fin de 2ᵉ période » (exposant typographique ᵉ ; N = 1 : « En fin de période » inchangé) [CP-2 « , toutes les N périodes » — remplacé] ; « pour le segmenté, reprend le format de "Fin de programme" qui est sous la roulette » → trois boutons texte au format du bouton « Fin du programme » (bleus, gris pour l'option en cours ou indisponible), à la place du segmenté natif de la Récurrence [segmenté natif de la Récurrence — remplacé ; segmentés Type de période et Placement inchangés]. Registre et CE-PROG-02-C (branche de documentation) : libellé à reporter, **préparé, non appliqué** (pas de fusion) : « [Recette du 12/12/2026 : valeur « En début/fin de Nᵉ période » ; options au format bouton texte.] ».
- **Recette du 12/12/2026 (soir), boutons du rythme** — classe **B** : « Lorsque Début de période ou Fin de période est sélectionné, Personnalisé est sélectionné aussi. Il ne faut pas. » → seule l'option en cours est bleue (convention des valeurs de la carte) ; les autres en noir, une option indisponible en gris. [Option en cours grise, autres bleues — remplacé.]
- **Recette du 12/12/2026 (soir), libellés du rythme** — classe **B** : « Écrire Début de période et Fin de période sur deux lignes » → « Début / de période » et « Fin / de période », centrés ; Personnalisé sur une ligne.
- **Recette du 12/12/2026 (soir), Début de période en insérés et format** — classe **B** : « Change ça, et laisse l'option active dans tous les cas. Par ailleurs utilise le format du contrôle segmenté du placement pour ces trois options. Même taille de texte » → (1) « Début de période » toujours disponible ; refus du domaine et raison supprimés [RP-2 « inséré, début : indisponible » et grisé — remplacés ; la consigne d'origine venait de la demande du complément, aucune source documentaire] ; (2) contrôle segmenté natif du Placement (même composant, mêmes texte et taille), libellés sur une ligne [boutons texte et libellés sur deux lignes — remplacés]. Classe **C** : **C-7** placement des repos insérés en début de période — r jours ajoutés avant les jours actifs de chaque N-ième période : premier repos B + (N − 1)·p, intervalle N·p + r ; la fin recule (interprétation, symétrique de l'inséré en fin de période, à confirmer).
- **Recette du 12/12/2026 (soir), largeur du segmenté** — classe **B** : « Début de période et fin de période ne s'affiche pas complètement, le contrôle s'augmenter trop large » ; réponse de Hermann à la question posée (libellés courts / segmenté sur mesure / largeur bornée) : « Et si on remplace personnalisée par autre » → libellé du segmenté « Autre » [« Personnalisé » — remplacé]. Le mode garde son nom « personnalisé » dans le domaine et la spec. À vérifier sur iPhone : le segmenté natif donne la même largeur aux trois segments, la plus large ; si « Début de période » ne tient toujours pas, la question reste ouverte.
- **Recette du 12/12/2026 (soir), taille des segmentés** — classe **B** : « il faut réduire la taille des contrôles segment au maximum » → taille de contrôle native la plus petite (`controlSize("mini")`) pour les trois segmentés (Type de période, Récurrence, Placement), primitive native conservée [taille standard — remplacée].
- **Recette du 12/12/2026 (soir), segmenté sur mesure** — classe **B** : « Début, autre, fin ne veut rien dire. Une il faut un contrôle segmenter sur Mesures qui reprenne le même format. » → `RhythmSegmented` (React Native) pour la Récurrence seulement : piste grise en capsule, pastille blanche ombrée animée, texte système 12 noir (gras sous la pastille), « Début / de période », « Autre », « Fin / de période » sur deux lignes. Exception explicite de Hermann à la priorité des primitives natives (REWORK06), motivée : le segmenté natif n'écrit qu'une ligne et donne à chaque segment la largeur du plus long. Type de période et Placement restent natifs (taille minimale). [Segmenté natif de la Récurrence — remplacé.]
- **Recette du 12/12/2026 (soir), ordre des options** — classe **B** : « OK, on garde ce contrôle, début de période ensuite fin de période ensuite personnalisée » → segmenté sur mesure validé ; ordre Début de période | Fin de période | Personnalisé ; libellé « Personnalisé » rétabli [ordre Début | Personnalisé | Fin (Figma PROG 13d) et libellé « Autre » — remplacés].
- **Recette du 12/12/2026 (soir), suite** — classe **B** (demandes explicites de Hermann) :
  - « Lorsqu'on change d'option, il ne faut pas que le haut de la fenêtre change de position » → carte centrée à l'ouverture puis haut fixe (`PlanningPopover`, `fixedTop`, carte de structure seulement) : elle grandit et rétrécit par le bas, dans la même limite basse, et défile au-delà [recentrage à chaque changement de hauteur — remplacé ; carte de la période inchangée].
  - « remettre le choix entre jours et semaines dans la roulette de la durée de période » → roues nombre et unité ; champ facultatif `periodUnit` (affichage ; `periodDays` reste en jours, sans migration) ; semaines de 1 à 8. La phrase reste en jours (non demandé).
  - « Quand on active et désactive Repos, il faut faire apparaître les options en tiroir » → lignes du repos dans un `DrawerReveal`, posées ouvertes à l'ouverture de la carte.
  - « remplacer Récurrence par Fréquence » → libellé de la ligne [« Récurrence » — remplacé].
  Registre et CE-PROG-02-C (branche de documentation) : libellé « Fréquence » et unité de la durée de la période à reporter, **préparé, non appliqué**.
- **Recette du 12/12/2026 (soir), défilement interne** — classe **B** : question de Hermann (« Pour quelle raison la fenêtre de la modale est elle deroulante à l'intérieur ? ») ; réponse : RP-6, aggravé par le haut fixe (place réduite sous un haut posé au centre). Choix de Hermann : « À » (option A) → haut fixe tant que la carte tient ; remonté juste assez quand elle atteindrait la limite basse, jamais au-dessus de la limite haute ; défilement seulement une fois toute la hauteur occupée [haut toujours fixe, place limitée au-dessous — remplacé].
- **Recette du 12/12/2026 (soir), valeur de la ligne Fréquence** — classe **B** : « Écrit "Début/Fin de période, 1 fois sur N" que je vois comment ça déborde » → valeur de la ligne « Fin de période, 1 fois sur 2 » ; N = 1 : « Fin de période » (idem début) [« En fin de 2ᵉ période », « En fin de période » — remplacés]. Essai demandé pour juger du débordement ; la phrase de réglage garde « en fin de 2ᵉ période » (non demandé).
- **Recette du 12/12/2026 (soir), Fréquence (suite)** — classe **B** : « On garde A, car B ne tient pas. Mettre aussi "Chaque début / fin de période". Lorsqu'on change l'option du contrôle segmenté, le cadre s'étend brutalement, cela doit être fait avec lentement. » → formulation « Fin de période, 1 fois sur N » validée ; N = 1 : « Chaque fin de période » / « Chaque début de période » [« Fin de période » — remplacé] ; ligne Premier repos en tiroir (`DrawerReveal`) quand on passe en Personnalisé ou qu'on le quitte [apparition immédiate — remplacée].

## Ouverture des modales lignes repliées (15/12/2026)

Demande de Hermann : « Quand les modales de la durée du programme et de la structure des repos s'ouvrent, elle doivent s'ouvrir avec toutes les ligne repliées, et dans un second temps la ligne sélectionnée s'ouvre. »

- Recette du 27/12/2026 (Hermann, n° 752 : « a l'ouverture de la modale, la date ou la durée ne doit pas s'étendre, la modale s'ouvre avec ses champs repliés par défaut ») : la modale de la période s'ouvre et reste toutes lignes repliées, quelle que soit la valeur touchée sur l'écran du programme ; une ligne se déplie seulement quand on la touche dans la modale.
- [Remplacé le 27/12/2026 :] Modale de la période (Début, Durée, Fin) : elle apparaît toutes lignes repliées ; la ligne touchée (Début, Fin : calendrier ; Durée : roue) se déplie une fois la modale affichée (fin du fondu d'apparition, `Modal.onShow`). [Ligne touchée dépliée dès l'ouverture (recette du 12/12/2026, « Durée ouvre aussitôt sa roue ») — remplacé.]
- Modale de la structure : ouverte depuis la phrase de réglage, sans ligne désignée ; elle repart toujours lignes repliées, quelle que soit la façon dont elle a été fermée.
- Classe **B** (comportement d'interface ; aucune règle métier) : cette spec ; pas de texte normatif contraire dans les contrats d'écran.
