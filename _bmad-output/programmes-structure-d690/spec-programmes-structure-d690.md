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

- **Q-D690-1 — Revenir à « Fin du programme »** après avoir choisi une date de dernier repos : aucun moyen décrit (D-690, PROG 13d). Recommandation : un bouton texte « Fin du programme » sous le calendrier déployé. **Opération bloquée seule** ; le choix d'une date est livré.

## Plan

Le plan directeur (PR #475, Q3-1, T1 « ancrage par version ») est annoté : pour les repos, Q3-1 est remplacé par D-690 (repos calés sur F) ; phases et fin restent recalées sur le nouveau début.

## Stories

- **S1 — Domaine** : `ProgramStructure.ts` (champs, validation, lecture), `programCalendar.ts` (`isRestDay`, `defaultFirstRest`, `settingForNewStart`), `phaseMutations.ts` (repos activé avec F par défaut, C1). Tests : F par défaut et choisi ; début avant et après F ; dernier repos (avant la fin, après la fin, inséré : fin recalculée) ; intégré et inséré ; calendaire.
- **S2 — Migration 053** et dépôt. Tests : version avec repos sans F, sans repos, déjà migrée ; chaîne depuis 52.
- **S3 — Écran** : `PlanningPopover` centré ; carte de période centrée, lignes de 44 ; phrase sans conséquence, toucher : sélecteur ; `ProgramStructureCard` (lignes, tiroirs `PeriodDrawer`, roues, segmentés, calendriers, interrupteur, explications) ; « Enregistrer » figé pendant la carte (recette R5). Tests d'écran.

## PRESERVE

Calendrier versionné, marche chronologique, phases (fraction calendaire, dernière phase jusqu'à E), fin fixe (D-673), séances et jours de repos (D-674), plan du programme (lot 4), carte de période (hors centrage et hauteur des lignes), recette du 12/12/2026.

## Synchronisation code et documentation

- **Classe A** : sélecteur de structure, phrase sans conséquence, date du premier et du dernier repos, repos calés sur F, carte de période centrée (registre D-690 et D-669 A02 précisé, CE-PROG-02-C « Sélecteur de période » et « Sélecteur de structure », calendrier « Règle commune » — branche `docs/programmes-paliers-reconciliation-20261210`, `0345cea5f`, déjà à jour). Aucun document modifié sur cette branche (pas de fusion).
- **Classe B** : plan directeur annoté (Q3-1 pour les repos, T1 Ancrage) sur `plan/programmes-paliers-20261210-v2` (`9767f8693`, instruction de Hermann : « Cela corrige l'arbitrage Q3-1 pour les repos : mets le plan à jour. »).
- **Classe C** : C1 à C5 (à présenter) ; Q-D690-1 (À CLARIFIER).
- **Classe D** : champs du réglage, migration 053, mode centré de `PlanningPopover`, dimensions partagées des tiroirs.
