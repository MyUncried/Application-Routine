# Début et fin à une échéance du programme — routines et repos (D-698)

Statut : **plan validé le 15/12/2026, en développement.** [Plan à valider (modèle de données), aucun code écrit — remplacé.]
Branche : `programmes/lot-5-paliers-20261214`. Départ : `f511a439d`.
Sources :
- registre D-698 (et D-690, D-691, D-693, D-696, D-697), branche `docs/programmes-paliers-reconciliation-20261210` (`e1babcf84`, `79c9da855`) ;
- Figma G6RY5Ebhgwb4AHIOYDwwvg : 14820:26788, 14821:26824, 14821:26963.

## Constats sur l'existant

- **Routine.** `startDate` et `repetition.end` (`UNTIL` date ou `FOR` durée) sont des dates ou des durées stockées en colonnes (`start_date`, `end_kind`, `end_date`…).
  - Le lien avec le programme est seulement **implicite** (D-635, `followedProgramPeriod`). Une fin égale à la fin du programme suit une prolongation ; un début égal au début du programme suit un début avancé.
  - Ce lien est déduit d'une égalité de dates. Il n'existe aucune référence explicite.
- **Repos.** `RestSetting.firstDate` et `lastDate` sont des dates dans le JSON de la version du calendrier. `lastDate` absent signifie « Fin du programme » (D-690).
- **Phases.** Elles ont des identifiants stables (`PhaseSetting.id`), conservés par la copie (D-696). Leurs bornes sont calculées par `computeProgramCalendar` (`PhaseSpan.bandStart`, `bandEnd`).

## Modèle de données proposé

```ts
type ProgramMilestone =
  | { kind: "PROGRAM_START" } | { kind: "PROGRAM_END" }
  | { kind: "PHASE_START"; phaseId: string } | { kind: "PHASE_END"; phaseId: string };
```

**Routine** : `startMilestone?: ProgramMilestone | null` et `endMilestone?: ProgramMilestone | null`.
- Absent ou `null` : « À une date ».
- Migration 062 : deux colonnes TEXT (JSON) `start_milestone` et `end_milestone`, nulles pour toutes les routines existantes. Elles restent donc « À une date ».
- La **référence fait foi**. `startDate` et `end UNTIL` restent stockés, mais seulement comme **date résolue**, recalculée depuis la référence. Ainsi, tout le calcul des créneaux, l'Agenda, les collisions, les paliers et les rappels restent inchangés.
- La date est recalculée par une seule fonction de domaine, `resolveRoutineMilestones(routine, calendar)`, à chaque point où l'échéance peut bouger :
  - enregistrement de la routine ;
  - enregistrement du programme (dates, structure D-693, phases), dans la boucle des routines membres déjà présente dans `commitEdit` ;
  - copie du programme (D-696), après le décalage des routines.
- **Fin à une échéance** : seulement avec une répétition (la ligne Fin n'existe pas avec « Aucune », D-697). La fin est stockée en `UNTIL` à la date résolue. « Pendant » et « Jusqu'au » sont affichés grisés, calculés.

**Repos** : `RestSetting.firstMilestone?` et `lastMilestone?`, dans le JSON de la version. Aucune migration SQL n'est nécessaire.
- `lastDate` absent sans `lastMilestone` équivaut à `{ PROGRAM_END }` : un « Fin du programme » existant devient cette échéance, sans réécriture.
- Les repos existants avec date gardent leur date (« À une date »).
- **Résolution pendant la marche du calendrier**, pas avant. En repos inséré, ce sont les repos qui déplacent les phases ; résoudre une date de phase avant de placer les repos serait circulaire.
  - « Début de <phase> » : la série démarre le premier jour où la marche entre dans cette phase.
  - « Fin de <phase> » : la série s'arrête au dernier jour de cette phase.
  - « Début » et « Fin du programme » : début de la marche, et fin (comportement actuel).

**Repli** quand une phase référencée est supprimée : la phase est absente de `setting.phases` de la dernière version.
- Une échéance de début se replie sur `PROGRAM_START`, une échéance de fin sur `PROGRAM_END`.
- Détection simple, par identifiant. Le repli est réécrit dans la référence au prochain enregistrement du programme.

## Règles

**Échéances proposées** (une fonction pure `milestoneChoices(calendar, side, today, start?)`) :
- dans l'ordre chronologique ;
- celles qui tombent aujourd'hui ou plus tard ;
- pour une fin, seulement celles qui ne sont pas antérieures au début ;
- programme à phase unique : seulement « Début du programme » et « Fin du programme » ;
- libellés « Début de <phase> » et « Fin de <phase> » ; une phase sans nom prend le nom du programme (D-691).

**Valeurs par défaut** :
- nouvelle routine rattachée : début à une date, aujourd'hui ; fin à une échéance, « Fin du programme » ;
- rattacher une routine existante à un programme ne change pas ses réglages ;
- hors programme : aucun changement.

**Borne** : une routine ne dépasse jamais la fin de son programme. Le calendrier de « Jusqu'au » et la roulette de « Pendant » sont plafonnés à la fin du programme, et la date résolue est bornée.

**Détachement** d'un programme : les échéances deviennent des dates (date résolue gardée), comme les bornes liées de B24.

**D-635 (bornes liées implicites) en « À une date »** : conservé tel quel, en préservation. Voir la question Q1. [Remplacé le 15/12/2026 (Hermann, Q1 : « non ») : seule l'échéance explicite fait suivre le programme ; migration 062.]

## Écrans

- **Planifier, routine rattachée** :
  - ligne « Début » avec un contrôle segmenté natif « À une date | À une échéance ». À une date : date et heure comme aujourd'hui. À une échéance : ligne « Échéance » (roulette des débuts, noms seuls), puis ligne « Heure ». [Remplacé le 15/12/2026 (Hermann : « Fusionne les lignes début et Date : première valeur […], quand on clique le contrôle segmenté apparaît en haut en petit au dessus de la modale des échéance ou de la roulette, en fonction de ce qu'on a choisi ») : une seule ligne « Début » — date ou nom de l'échéance, puis l'heure ; la première valeur déplie le segmenté en haut du tiroir, puis le calendrier ou la roulette des échéances.]
  - Ligne « Fin » sous « Répétition », avec le même contrôle. À une date : Pendant et Jusqu'au comme aujourd'hui. À une échéance : ligne « Échéance » (roulette des fins), Pendant et Jusqu'au en gris. [Remplacé le 15/12/2026 (Hermann : « Même chose pour les lignes Fin et Jusqu'à ») : une seule ligne « Fin » (date ou nom de l'échéance) qui déplie le segmenté en haut, puis le calendrier ou la roulette des fins ; « Pendant » dessous, grisé à une échéance.]
  - Hors programme : inchangé.
- **Carte de structure** : « Premier repos » (Personnalisé) et « Dernier repos » avec le même contrôle. À une date : calendrier ; à une échéance : roulette.
- **Primitives réutilisées** : contrôle segmenté natif et roulettes déjà en place (carte de structure, Pendant / Jusqu'au), pour respecter REWORK06.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : format en lignes D-697, Pendant / Jusqu'au en date, répétition, jours, séance par créneau, paliers, rappel, carte de structure hors des deux lignes de repos, calcul des créneaux, D-635 en date.
- **CHANGE** : lignes Début et Fin d'une routine rattachée ; lignes Premier et Dernier repos ; résolution des échéances aux points d'écriture cités.
- **FORBIDDEN** : changer de primitive, refondre le format en lignes, toucher les routines hors programme.

## Tests prévus

Domaine :
- résolution de chaque type d'échéance ;
- recalcul après un changement de dates, de structure, de phases et une copie ;
- filtrage (passées, fin avant début, phase unique) ;
- repli après suppression de phase ;
- valeurs par défaut ;
- repos : premier et dernier à une échéance, en repos intégré et inséré.

Persistance : migration 062 (routines existantes inchangées, colonnes nulles) ; aller-retour des échéances.

Écran : contrôle segmenté et lignes en mode échéance, Pendant et Jusqu'au grisés, rien de nouveau hors programme, roulettes des repos.

## Questions

- **Q1** : routine « À une date » dont la fin égale la fin du programme. Proposition : garder le suivi implicite D-635 (prolongation suivie). Avec D-698, l'échéance explicite deviendrait la seule façon de suivre, mais modifier D-635 sortirait du périmètre.
- **Q2** : pour la fin à une échéance d'une routine sans répétition, il n'y a pas de ligne Fin (D-697). Proposition : rien à faire.

## Écarts relevés dans les sources (hors D-698)

- **D-699** (`79c9da855`) fixe « Au début de chaque phase » pour la nature et « Au début de <phase> » pour un passage. Le code livré aujourd'hui (`f8fd297fb`) affiche « En début de phase » et le nom de la phase seul. Correction de conformité (classe A) à faire.
- Le patch du registre préparé pour les paliers (`registre-D-698-paliers.patch`) utilise le numéro D-698, désormais pris par les échéances. Il faut le renuméroter (D-700) à la régénération.

## Décisions de Hermann du 15/12/2026

- Modèle de données validé tel que proposé.
- **Q1** : « Suivi implicite par égalité de dates (D-635) : non. […] une fin qui suit le programme parce qu'elle tombe par hasard le même jour devient une règle cachée et ambiguë. » La migration 062 donne l'échéance « Fin du programme » aux routines rattachées dont la fin égale celle du programme, et « Début du programme » à celles dont le début égale le début du programme. Ensuite, seule l'échéance explicite fait suivre le programme ; une routine « À une date » garde sa date. D-635 annoté dans le patch du registre.
- **Q2** : pas de ligne Fin sans répétition ; le début à une échéance reste possible.
- **D-699** : code aligné. **Numérotation** : D-701 (premier numéro libre après D-700). [Renuméroté D-703 le 15/12/2026 : la branche de documentation a attribué D-701 (période du programme) et D-702 (plusieurs repos) entre-temps ; patch régénéré sur `d1e757231`.]

## Implémentation (15/12/2026)

Commits `2db254263` (domaine, migration, services), `d6cc1ba33` (import), puis le commit des écrans et de la documentation.

- **Domaine** : `programMilestones.ts` (référence, date, choix proposés, repli, JSON) ; `routineMilestones.ts` (dates d'une routine : début jamais avant aujourd'hui ni avant un début déjà passé, fin bornée entre le début et la fin du programme, repli réécrit dans la référence).
- **Repos** : `RestSetting.firstMilestone` / `lastMilestone`, résolus pendant la marche du calendrier (`walkRestDay`) : « Début de <phase> » démarre la série au premier jour où la marche entre dans la phase ; « Fin de <phase> » arrête la série au premier repos qui commencerait après la phase (un repos commencé se termine, D-690). « Fin du programme » s'enregistre sans date ni échéance (valeur historique).
- **Données** : migration 062, colonnes `start_milestone` / `end_milestone` ; bornes égales à celles du programme reprises en échéances ; dates inchangées. Détachement : échéances retirées, dates gardées ; changement de programme : retirées.
- **Recalcul** : enregistrement du programme (dates, structure, phases), de la routine, copie (D-696).
- **Planifier** : segmenté natif « À une date | À une échéance » dans les lignes Début et Fin ; ligne « Échéance » (roulette native) ; « Heure » séparée ; Pendant et Jusqu'au grisés, non modifiables. Interprétation : en « À une date », la date et l'heure restent dans une ligne libellée « Date » sous la ligne Début (les maquettes ne montrent pas ce cas). Ordre conservé : Répétition, Jours, Fin (constat a du 14/12). Nouvelle routine rattachée : fin « Fin du programme ».
- **Carte de structure** : segmenté en tête du tiroir du premier (Personnalisé) et du dernier repos, puis calendrier ou roulette (PROG 13f). Bouton « Fin du programme » de Q-D690-1 retiré (remplacé par l'échéance).
- **Choix proposés** : conformes aux maquettes (débuts : début du programme puis chaque phase ; fins : chaque phase sauf la dernière, puis fin du programme).
- **Garde de cantonnement** (`legacyModeConfinement`) : variable locale `target` des paliers renommée `sessionsNeeded` (aucun changement de comportement).

**Synchronisation code / documentation** : classe **B** (D-698, demande explicite de Hermann du 14/12 et validation du 15/12). Documents : cette spec ; spec D-690 annotée (Q-D690-1 remplacé) ; patch du registre `_bmad-output/programmes-lot-5/registre-D-701-paliers-D-698-precisions.patch` (D-635 annoté, précision D-698), **préparé, non appliqué** (registre sur la branche de documentation non fusionnée).

**Tests** : `programMilestones.d698.test.ts` (dates, choix, repli, routines, repos intégrés et insérés), `migration062.milestones.test.ts`, `programLot2.bornage` (D-635 réécrit), `programLot2b.recouvrements`, `programCopy`, `planningDraft.d698`, `PlanningScreen.integration` (défaut, segmentés, roulettes, hors programme), `ProgramScreens` (premier et dernier repos). Aucune vérification visuelle automatique : recette sur iPhone.

## Ligne Début fusionnée (15/12/2026)

Demande de Hermann : « Fusionne les lignes début et Date : première valeur : "à définir", quand on clique le contrôle segmenté apparaît en haut en petit au dessus de la modale des échéance ou de la roulette, en fonction de ce qu'on a choisi. »

- Une seule ligne « Début » : première valeur = date (« À une date ») ou nom de l'échéance ; seconde valeur = heure (roulette inchangée).
- Toucher la première valeur déplie un tiroir : segmenté natif « À une date | À une échéance » en haut (taille « mini »), puis le calendrier ou la roulette des échéances ; changer le segmenté garde le tiroir ouvert, sa hauteur suit en fondu.
- Hors programme : même ligne, tiroir sans segmenté (calendrier seul), comme avant.
- **Interprétation** : « "à définir" » lu comme « la première valeur, définie ainsi » (date ou échéance), et non comme un libellé « À définir » affiché par défaut — le début par défaut reste « À une date, aujourd'hui » (D-698). À confirmer.
- Ligne Fin inchangée (segmenté dans la ligne, demande limitée au début). [Remplacé le même jour : « Même chose pour les lignes Fin et Jusqu'à » — voir ci-dessous.]
- Classe **B** (évolution validée de D-698) : cette spec ; précision ajoutée au patch du registre (préparé, non appliqué).

## Ligne Fin fusionnée (15/12/2026)

Demande de Hermann : « Même chose pour les lignes Fin et Jusqu'à ».

- Routine rattachée : une seule ligne « Fin » (date ou nom de l'échéance), à la place de la ligne Fin du segmenté, de la ligne « Échéance » et de « Jusqu'au » ; la toucher déplie le segmenté natif en haut, puis le calendrier ou la roulette des fins ; changer le segmenté garde le tiroir ouvert.
- « Pendant » reste dessous : modifiable à une date, grisé et calculé à une échéance. [Remplacé le même jour — voir « Pendant avant Fin ».]
- Hors programme : inchangé (Pendant, puis Jusqu'au) — D-698 : « Hors programme : nothing changes ».
- **Interprétation** : libellé « Fin » (la valeur peut être une échéance : « Jusqu'au Fin du programme » serait incorrect) et position de l'ancienne ligne Fin, avant Pendant (comme la ligne Début fusionnée garde la place de « Début »). À confirmer. [Position remplacée le même jour : Pendant avant Fin.]
- Classe **B** : cette spec ; précision ajoutée au patch du registre (préparé, non appliqué).

## Pendant avant Fin, un seul cadre (15/12/2026)

Demande de Hermann : « Remet la ligne pendant avant la ligne fin. Si une échéance est sélectionnée pour la fin, le Pendant est grisé. Il doit rester actif. Si on change pendant, Fin est recalculé avec la date exacte. Un seul cadre de Programme à Fin ».

- Ordre : Répétition, Jours, Pendant, Fin.
- Pendant toujours modifiable ; avec une fin à une échéance, le tourner (nombre ou unité) fait passer la fin « À une date », à la date exacte calculée ; l'échéance se rechoisit dans le tiroir de Fin. [Pendant grisé et calculé à une échéance (D-698, Figma 14820:26788) — remplacé.]
- Un seul cadre de Programme à Fin (Programme, Début, Répétition, Jours, Pendant, Fin). [Deux cadres (D-697) — remplacé.] Occurrence seule : cadre de Programme et Début, sans répétition (inchangé).
- Classe **B** : cette spec ; précision ajoutée au patch du registre (préparé, non appliqué).

## Fin compatible avec le début ; « À redéfinir » (15/12/2026)

Demandes de Hermann : « il faut que la modale Fin n'affiche que les phases postérieures à celle choisie dans début si une a été choisie » ; « La modale Fin est mise à jour mais seulement quand on l'ouvre. Il faut mettre une valeur par défaut, par exemple "À redéfinir" si la valeur actuelle n'est plus compatible. »

- Fins proposées : jamais avant le début ; avec un début « Début de <phase> », la fin de cette phase, des phases suivantes, ou la fin du programme. [Interprétation : la fin de la phase choisie au début reste proposée.]
- Fin à une échéance devenue incompatible (début déplacé après elle) : la ligne Fin affiche aussitôt « À redéfinir » ; la roulette de Fin commence par « À redéfinir », puis les fins compatibles ; l'enregistrement est grisé jusqu'au nouveau choix. Aucune échéance n'est choisie d'office.
- Classe **B** (précise D-698) : cette spec ; patch du registre déjà porteur de D-698 (préparé, non appliqué).

## Phase déplacée : la routine suit dès la modification (15/12/2026)

Constat de Hermann : « Fin de routine : option Fin = Fin de phase, déplacer la date de la fin de phase ne change pas la date de fin de routine. À vérifier aussi pour le repos, et pour les dates de début. »

- Cause : l'écran du programme affichait les routines recalculées sur la seule période du programme (aperçu du lot 2), sans les phases du brouillon ; la barre de la routine dans le plan ne bougeait donc pas avant la coche. L'enregistrement (`commitEdit`) recalculait déjà correctement.
- Correction : routines affichées recalculées dans le calendrier du brouillon, celui que la coche enregistre — début et fin à une échéance suivent la phase aussitôt.
- Repos : premier et dernier repos à une échéance se résolvent dans la marche du calendrier ; ils suivent déjà la phase (vérifié par test).
- Classe **A** (conformité à D-698 : « dates d'une routine recalculées depuis ses échéances ») : aucune règle modifiée.
