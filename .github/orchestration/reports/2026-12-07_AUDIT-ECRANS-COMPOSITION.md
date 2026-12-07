# Audit écran par écran de la Composition (formats, exercice libre, Déroulé) et résolution des écarts Figma — 07/12/2026

## Identifiant et objectif

Demande de Hermann (07/12/2026) : « Il reste de nombreux écarts entre Figma et la solution développée pour la Composition (formats, exercice libre, Déroulé). Lis docs/PROMPT-CLAUDE-CODE-AUDIT-ECRANS-COMPOSITION-FIGMA-2026-12-07.md (branche docs/planification-grille-creneaux, sans la fusionner) et exécute-le […] Là où Figma contredit une décision écrite […], ne tranche pas : consigne-le dans « À arbitrer ». »

Prompt lu sur `origin/docs/planification-grille-creneaux` (commit `c112fd13f`), sans fusion. Il remplace le prompt du 06/12 (mouvements repliés / dépliés).

## Branche et commit de départ

`recette/agenda-axe-20261124` @ `aa008bc89`, arbre propre. Aucune fusion, aucun rebase, aucun push.

## Méthode (phase 1, audit — aucune correction avant ce commit)

- Figma `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP » : les 22 nœuds listés par le prompt lus (capture de chaque nœud, contexte de design ou métadonnées). L'ancien nœud Progression 13705:25071 n'est pas suivi.
- Code : lecture des composants (`FormatsWindow.tsx`, `FormatCard.tsx`, `OccurrenceCard.tsx`, `CompositionScreen.tsx`, `FormatModelScreen.tsx`, `ForTimeBlocks.tsx`, `FormatTables.tsx`, `ExecutionParametersSheet.tsx`, `sheetTable.tsx`, `chronologyPresentation.ts`, `compositionPresentation.ts`, `FormatTimelineFrame.tsx`, chaînes `fr.ts`), attentes des tests existants, et pour EMOM / Death By / For time un rendu réel de la Composition au banc (hors dépôt) relevant les textes.
- Sources de décision : registre (chapitre 07, branche de documentation, D-604 à D-633), `KODJO-Formats-entrainement-2026-11-02.md`, DSF `DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md`. Les numéros D-641 à D-646 cités dans le code correspondent à D-627 à D-629 du registre de la branche de documentation (numérotation des deux branches différente).
- L'audit a été conduit en quatre groupes d'écrans en parallèle, en lecture seule ; la synthèse et les classements sont relus ici.
- Écarts purement visuels (mesures, couleurs) relevés seulement s'ils sont nets ; l'audit porte sur lignes, champs, ordre, libellés, états et comportements.
- Correction de l'audit du 06/12 : l'AMRAP de Figma n'a ni condition d'arrêt globale ni ligne Durée (durée dans l'en-tête, en bleu), la colonne « À l'échec » y est dessinée ; la « modale » AMRAP est dessinée en place ; la ligne « Repos entre les tours » de l'écran EMOM appartient au Circuit qui l'entoure, pas à l'EMOM.

Abréviations : EPS = `src/features/activities/ExecutionParametersSheet.tsx` ; FMS = `src/features/sessions/FormatModelScreen.tsx` ; fr = `src/shared/i18n/resources/fr.ts`.

## Tableaux d'audit (avant correction)

### 1. P-Formats — Choix du format, deux colonnes (9977:19613)

| élément | Figma | développé | écart | classement |
|---|---|---|---|---|
| Titre, fermer | « Créer un exercice », croix ronde à gauche | idem (FormatsWindow.tsx:462-465) | aucun | — |
| Ordre des 12 cartes | Exercice libre, Renforcement / Superset, Progression / À l'échec, Death by / HIIT, Tabata / 30/30, EMOM / AMRAP, For time | carte libre puis `FORMAT_MODEL_ORDER` | aucun | — |
| Titres et sous-titres | « Construire son propre exercice »… | fr.ts:823-837, identiques | aucun | — |
| Présentation | fenêtre de 370 centrée, rayon 28, sous un voile | feuille native iOS pleine largeur, sans voile (essai de Hermann du 04/11, commentaire FormatsWindow.tsx:450-454) | présentation | à arbitrer |

### 2. Exercice, format et circuit repliés — déroulé affiché (13531:24258) / masqué (13635:24341)

| élément | Figma | développé | écart | classement |
|---|---|---|---|---|
| En-tête fixe, Liste / Déroulé | X, « Composer une séance », guidage ; Liste à gauche (D-621, DSF §4) | idem | aucun | — |
| Durée totale de la séance | « ≥ 30’00’’ », Inter Bold 18 | Regular 14 (`CompositionContextHeader.tsx:237-245`) | état (typographie) | corriger |
| Borne de départ | « Compte à rebours » + « 10’’ » | « Compte à rebours initial » (fr.ts:930) | libellé | corriger |
| Carte d'exercice, ligne 2 | « 3 séries var. · 10 rép. · 2 côtés », « 1 série · 10 rép. », « 45’’ · 2 côtés » | « 3 × 10 · 12 · 14 rép. », côté en icône (`compositionPresentation.ts:483-505`, D-582) | libellé | à arbitrer (A-3) |
| Cartes AMRAP, EMOM (résumé, durée) | « Buy-in 50 rép. + 2 mouvements », « 12’00’’ » bleu ; « 3 tours · à la suite · 2 mouvements » | idem | aucun | — |
| Frise sous une carte de format | frise + légende seules | + rangée de repères « 0 … durée » (`FormatTimelineFrame.tsx:119-124`) | en trop | corriger |
| Frise sous une carte d'exercice (déroulé affiché) | aucune | `ExerciseSeriesStrip` (demande de Hermann du 03/12) | en trop | à arbitrer (A-5) |
| En-tête de Circuit, repos entre les tours | « Circuit », « Séries groupées », « 2 tours », « ≥ 8’00’’ » ; sablier, « 1’00’’ » | idem (D-618, D-638) | aucun | — |
| Cycle (24341) | chevron « ^ » | aucun chevron (D-619, DSF §2 : « le Cycle ne se replie pas ») | état | à arbitrer (A-4) |
| Fin de séance | valeur sur 24258, absente sur 24341 | valeur | incohérence interne à Figma | aucun changement |
| Action finale | « Continuer » | « Enregistrer » (Hermann 26/11, DSF §8) | libellé | à arbitrer (A-2) |

### 3. Composition — Déroulé (13818:24906)

| élément | Figma | développé | écart | classement |
|---|---|---|---|---|
| Contrôle, compte à rebours, titres EMOM / Circuit / AMRAP, pauses | conformes | idem | aucun | — |
| Total | « ≈ 1h 19’40’’ », Bold 18 | « ≈ 1h 20′ » (sans secondes au-delà d'une heure, Hermann 08/11), Regular 14 | typographie ; secondes | typographie : corriger ; secondes : à arbitrer (A-6) |
| Ligne de série | « S1 · 0’45’’ » | « S1 · 45″ » (`chronologyPresentation.ts:107`) | libellé | corriger (DSF §8) |
| Heure de début | absente | absente (D-630) | aucun | — |

### 4. Exercice libre déplié — séries variables (13531:24738)

| élément | Figma | développé | écart | classement |
|---|---|---|---|---|
| Ordre des lignes | Mode, Condition d'arrêt, Phases, Séries + tableau, Récupération, Paramètres avancés | …, Séries + tableau, Charge, De chaque côté, (Pause entre les côtés), Cadence, Durée de l'exercice, Récupération (EPS:4040-4405) | ordre | corriger (Récupération après le tableau ; Paramètres avancés) |
| Mode | Durée \| Distance \| Répétitions | Durée \| Répétitions | « Distance » absente | à arbitrer (A-7) |
| Séries | Identiques \| **Variables**, libellé seul | option avec nombre (« 3 séries variables ») et chevron | état | corriger |
| En-tête du tableau | Série \| Répétitions \| Charge \| Pause | (vide) \| Répétitions \| Pause \| Charge | ordre ; « Série » absent | corriger |
| Lignes | « Série 1 » | « 1 » | libellé | corriger |
| « + Ajouter une série » | sous le tableau | absent (nombre réglé dans l'option) | absent | corriger |
| Ligne Charge Avec / Sans | absente (charge en colonne) | présente | en trop | à arbitrer (A-8) |
| Paramètres avancés (replié) | ligne « Paramètres avancés » + résumé « De chaque côté · cadence 4'' » | absente | absent | corriger |
| Durée de l'exercice | absente | présente | en trop | à arbitrer (A-9 : D-433 « ligne toujours présente ») |

### 5. Exercice libre déplié — séries identiques (13543:24368)

| élément | Figma | développé | écart | classement |
|---|---|---|---|---|
| Séries | Variables \| **Identiques** | idem | aucun | — |
| Tableau d'une ligne | Séries \| Répétitions \| Charge \| Pause, croix inactive en fin de ligne | mêmes colonnes, sans croix | croix inactive absente | corriger |
| Charge sans charge | « — » dans le tableau, aucune ligne | « — » et ligne Charge | ligne en trop | à arbitrer (A-8) |
| Récupération | après le tableau | dernier cadre | ordre | corriger |
| Paramètres avancés (déplié) | en retrait : De chaque côté, Cadence | lignes toujours visibles, avant Récupération | absent / ordre | corriger |
| De chaque côté = Avec | « Avec » seul ; aucune ligne de plus | notation « DD… → GG… » (menu natif) ; ligne « Pause entre les côtés » | libellé ; ligne en trop | libellé : à arbitrer (A-10) ; Pause entre les côtés : à arbitrer (A-11) |
| Cadence « Autre » | « Autre · 4'' » | « 4″ » à la place d'« Autre » (règle PRE-5) | libellé | corriger (présentation en place seulement) |

### 6. Paramètres avancés dépliés — phases (13574:24318)

| élément | Figma | développé | écart | classement |
|---|---|---|---|---|
| Ordre | comme les écrans 4 et 5 | comme les écrans 4 et 5 | ordre | corriger (même correction) |
| En-tête du tableau des phases | Phase \| Libellé \| Durée | (vide) \| Libellé \| Durée | « Phase » absent | corriger |
| Lignes de phases | poignée, « Phase 1 », libellé modifiable, croix active | structure figée, « 1 », croix inactive (D-608 point 6) | libellé ; état / comportement | « Phase n » : corriger ; structure modifiable : à arbitrer (A-12) |

### 7. Format AMRAP déplié (13590:24362)

| élément | Figma | développé | écart | classement |
|---|---|---|---|---|
| En-tête, frise | « AMRAP », « Buy-in 50 rép. + 2 mouvements », « 12’00’’ » bleu | idem | aucun | — |
| Ligne Durée | dans l'en-tête seulement | aussi dans le panneau des paramètres (FMS:1556) | en trop | corriger |
| Nombre d'AMRAP, Repos entre deux AMRAP | absents | présents | en trop | à arbitrer (retrait déjà annoncé par Hermann : blocs portés par le circuit) |
| Repos après chaque tour de boucle | seule ligne, après les tableaux | avant les tableaux | ordre | corriger |
| Colonne du buy-in | « Tour 1 » | « Objectif » (FMS:2941) | libellé | corriger |
| Titre de la boucle | « + Mouvements » | « + En boucle » (D-629 : « En boucle » pour AMRAP et For time) | libellé | à arbitrer (A-13) |
| Unité sous le nom | « (rép.) » | « rép. » (`ForTimeBlocks.tsx:840-843`) | libellé | corriger |
| Charge | « (20 kg) » sous l'objectif seulement si Avec | idem | aucun | — |
| Mouvement en durée à l'échec | Gainage 30'' à l'échec | À l'échec réservé aux Répétitions (recette du 05/11) | comportement | à arbitrer (A-14) |

### 8. Paramétrage d'un exercice du format AMRAP (13608:24324) et Buy-in déployé (13627:24347)

| élément | Figma | développé | écart | classement |
|---|---|---|---|---|
| Conteneur | en place sous la ligne du mouvement | en place (D-642) | aucun | — |
| Lignes du bloc | Mode, De chaque côté | Mode, Condition d'arrêt, Rôle, Nombre de répétitions, Incrément par tour, Charge, De chaque côté | en trop | à arbitrer (A-15 : D-604, D-608 point 9, D-633 point 2) |
| Mode | avec Distance | sans Distance | absent | à arbitrer (A-7) |
| Colonne du buy-in | « Tour 1 » | « Objectif » | libellé | corriger (même correction qu'en 7) |

### 9. Format EMOM déplié dans un circuit (13531:24564) et mouvement déployé (13650:24348)

| élément | Figma | développé | écart | classement |
|---|---|---|---|---|
| Carte : résumé | « 3 tours · à la suite · 2 mouvements » | idem | aucun | — |
| Carte : durée | « 6’30’’ » en noir (calculée) | durée du tour en bleu, modifiable (`carrierPresentation.ts:23-24`, CompositionScreen.tsx:10319-10333) | libellé, état | corriger |
| Paramètres globaux : ordre | Nombre de tours, Exécution, Intervalle | Nombre de tours, Intervalle, …, Exécution en dernier (FMS:1528) | ordre | corriger |
| Intervalle | contrôle « Global · 1’00’’ » \| « Variable » | valeur unique | contrôle absent | corriger, sous réserve de déduire le mode des intervalles stockés (sinon `SCOPE_EXPANSION_REQUIRED`) |
| Durée totale, Récupération entre les mouvements | absentes | présentes | en trop | à arbitrer (A-16) |
| Tableau : colonnes | « Tour 1 / 2 / 3 » | « T1… » ; « S1… » en « À la suite » (D-532) | libellé | à arbitrer (A-17) |
| Cellule : intervalle du tour en mode Variable | au-dessus de la valeur | absent | absent | corriger (même chantier que Global / Variable) |
| Unité | « (rép.) » | « rép. » | libellé | corriger |
| Bloc : Mode | avec Distance | sans | absent | à arbitrer (A-7) |
| Bloc : Condition d'arrêt, tableau par série | absents (valeurs dans les cellules de la carte) | présents (D-604, D-607 point 6) | en trop | à arbitrer (A-18) |
| Bloc : Charge, De chaque côté | dans cet ordre ; menu natif conservé | idem | aucun | — |

### 10. Format Death By déplié (13664:24286)

| élément | Figma | développé | écart | classement |
|---|---|---|---|---|
| Carte : à droite | « À l’échec » en bleu | « ≥ 1′00″ » | libellé | corriger (Formats §12 : fin du défi « à l'échec ») |
| Paramètres globaux : ordre | Exécution, Intervalle, Récupération | Intervalle, …, Exécution en dernier | ordre | corriger |
| Intervalle | Global \| Variable | valeur unique | contrôle absent | corriger (même chantier) |
| Condition d'arrêt globale | absente | présente (lecture seule) | en trop | à arbitrer (A-19) |
| Tableau Départ, ± / tour ; charge si Avec | idem | idem | aucun | — |
| Unité | « (rép.) » | « rép. » | libellé | corriger |
| Bloc : ordre et libellé | Mode, Charge, De chaque côté, Répétitions de départ, Incrément, Intervalle | Mode, Condition d'arrêt, Nombre de répétitions, Incrément, Intervalle, Charge, De chaque côté | ordre, libellé | à arbitrer (A-20 : D-604) |
| Bloc : Intervalle | Global \| Variable | valeur unique | contrôle | corriger (même chantier) |

### 11. Format For time déplié (13677:24309), buy-in déployé (13685:1333), boucle déployée (13685:1528)

| élément | Figma | développé | écart | classement |
|---|---|---|---|---|
| Carte : résumé avec buy-in | « Buy-in · 3 tours · 2 mouvements » | « Buy-in {prescription} + 2 mouvements » | libellé | corriger |
| Carte : « sans limite » | une ligne | « Sans\nlimite » (Hermann, 03/12) | libellé | à arbitrer (A-21) |
| Ordre Exécution / Temps limite | Exécution puis Temps limite | Temps limite puis Exécution (registre 15/11, recette 17/11) | ordre | à arbitrer (A-22) |
| Temps limite : libellé, valeur vide | « Temps limite (optionnel) », « — » | « Temps limite », « Sans limite » | libellé, état | corriger |
| Buy-in, buy-out : colonnes | « Tour 1 » | « S1 » (séries propres FT-4 / FT-12) | libellé | à arbitrer (A-23) |
| Titre de la boucle | « + Mouvements » | « + En boucle » | libellé | à arbitrer (A-13) |
| Unité | « (rép.) » | « rép. » | libellé | corriger |
| Bloc : lignes | Mode, Charge, De chaque côté | Mode, Rôle, Séries + tableau (Pause « — »), Charge, De chaque côté | en trop | à arbitrer (A-24 : D-604, décisions des 16 et 17/11) |
| 13685:1528 | « (20 kg) » alors que Charge est « Sans » | charge seulement si Avec | erreur de maquette | aucun (D-633 prévaut) |

### 12. Tabata (13703:24378), HIIT (13706:24547), 30/30 (13705:24401)

| élément | Figma | développé | écart | classement |
|---|---|---|---|---|
| Nombre de séries, Exécution, tableau Intervalle \| Pause, charge si Avec | conformes | idem | aucun | — |
| Récupération entre les mouvements | Tabata, HIIT, 30/30 (à la suite) | Tabata seulement (D-610 point 1) | absent (HIIT, 30/30) | à arbitrer (A-25) |
| Durée totale | absente | présente | en trop | à arbitrer (point connu) |
| Bloc : Mode | dessiné | absent (D-604 : durée imposée) | absent | à arbitrer (point connu) |
| Nombre de Tabata / Repos entre les cycles | non dessiné | non développé (D-607 point 4) | — | à arbitrer (point connu) |
| Bloc : Objectif de répétitions, Charge, De chaque côté, Cadence | dans cet ordre | idem | aucun | — |

### 13. Renforcement (13705:24627), À l'échec (13705:24858)

| élément | Figma | développé | écart | classement |
|---|---|---|---|---|
| Paramètres, tableau Séries \| Objectif \| Pause, charge si Avec | conformes (Durée totale mise à part) | idem | aucun | — |
| Durée totale (Renforcement) | absente | présente | en trop | à arbitrer (point connu) |
| Bloc : Mode | avec Distance | sans | absent | à arbitrer (A-7) |
| Bloc Renforcement : Nombre de répétitions, de séries, Pause | absents | présents (D-610 point 3) | en trop | à arbitrer (A-26) |
| Bloc À l'échec : Nombre de séries, Pause | absents | présents (Hermann, 30/11, constat G) | en trop | à arbitrer (A-27) |
| Bloc À l'échec : Cadence | présente | absente (D-604, D-607 point 2) | absent | à arbitrer (A-28) |

### 14. Superset (13705:25289)

| élément | Figma | développé | écart | classement |
|---|---|---|---|---|
| 1re ligne | « Nombre de tours », « 3 » | « Circuit », « 3 tours » (fr.ts:694, FMS:1636) | libellé, valeur | corriger (aucune décision écrite pour « Circuit ») |
| Récupération après le tour, tableau Tour 1…3 | conformes | idem | aucun | — |
| Durée totale | absente | présente | en trop | à arbitrer (point connu) |
| Bloc : Séries, Nombre de répétitions, Pause | absents | présents (D-607 point 5) | en trop | à arbitrer (A-29) |
| Bloc : Mode | avec Distance | sans | absent | à arbitrer (A-7) |

### 15. Progression — séries variables (13844:24930) / identiques (13844:25132)

| élément | Figma | développé | écart | classement |
|---|---|---|---|---|
| Carte : résumé | « 3 séries · 2 mouvements » | « À la suite · 2 mouvements » (`FormatCard.tsx:39-49`) | libellé | corriger |
| Carte repliée, tableau S1…S3, aucune pause globale | conformes (D-632) | idem | aucun | — |
| Durée totale | absente | présente | en trop | à arbitrer (point connu) |
| Séries Identiques \| Variables, choix à droite | conformes | idem | aucun | — |
| Tableau Variables : en-tête | Série \| Répétitions \| Charge \| Pause | (vide) \| Répétitions \| Charge \| Pause | « Série » absent | corriger |
| Tableau Variables : lignes | « Série 1… » | « 1… » | libellé | corriger (D-632 écrit « S1… » : simple notation) |
| Poignée de déplacement | aucune | poignée grisée | en trop | corriger (D-632 : ni déplacement de série) |
| Tableau Identiques « Chaque série » | conforme | idem | aucun | — |
| Bloc : Mode | avec Distance | sans | absent | à arbitrer (A-7) |

## Règles communes (toutes les pages)

Charge entre parenthèses sous la valeur seulement si « Avec » (D-610, D-633) : conforme partout. Charge avant « De chaque côté » (D-633) : conforme. Option sélectionnée à droite : conforme (le contrôle Liste / Déroulé en est exclu, D-621, DSF §4). Menu natif « De chaque côté » conservé. 5 mouvements au plus : conforme.

## Corrections retenues (phase 2, un commit par format ou écran)

1. Composition repliée : « Compte à rebours » ; durée totale Bold 18 ; frise de format sans repères.
2. Déroulé : cible des lignes en m’ss’’.
3. Unité sous le nom de mouvement entre parenthèses (tableaux de tous les formats).
4. Superset : « Nombre de tours », « 3 ».
5. Progression : résumé de carte ; « Série » / « Série n » ; poignée retirée.
6. AMRAP : ligne Durée retirée en place ; Repos après chaque tour après les tableaux ; colonne du buy-in « Tour 1 ».
7. For time : résumé de carte ; « Temps limite (optionnel) », « — ».
8. EMOM : durée calculée en noir sur la carte ; ordre des paramètres ; Intervalle Global / Variable.
9. Death By : « À l'échec » sur la carte ; ordre des paramètres ; Intervalle Global / Variable.
10. Exercice libre : ordre (Récupération après le tableau), Paramètres avancés repliables, option Variables sans nombre, « + Ajouter une série », tableau Série \| Répétitions \| Charge \| Pause, croix inactive, « Autre · 4'' », « Phase » / « Phase n ».

## À arbitrer (Hermann) — non tranché

- **A-1** Fenêtre des formats : fenêtre centrée sous un voile (Figma) / feuille native pleine largeur (essai du 04/11).
- **A-2** Action finale : « Continuer » (Figma) / « Enregistrer » (Hermann 26/11, DSF §8).
- **A-3** Ligne 2 de la carte d'exercice : « 3 séries var. · 10 rép. · 2 côtés » (Figma, incohérent selon les cas) / D-582 « 3 × 10 · 12 · 14 rép. », côté en icône.
- **A-4** Chevron du Cycle : dessiné / D-619, DSF §2 « le Cycle ne se replie pas ».
- **A-5** Frise sous les cartes d'exercice en déroulé affiché : absente / demande de Hermann du 03/12.
- **A-6** Total au-delà d'une heure : secondes (Figma) / sans secondes (Hermann 08/11).
- **A-7** Mode « Distance » (tous les blocs) : dessiné / absent du modèle (Formats §3 : « point ouvert, à décider séparément ») ; l'ajouter change le modèle de données (interdit).
- **A-8** Ligne Charge de l'exercice libre : absente de Figma / aucun autre moyen dessiné de passer en « Avec ».
- **A-9** Durée de l'exercice : absente / D-433 « ligne toujours présente ».
- **A-10** « De chaque côté » Avec : « Avec » seul / notation « DD… → GG… » (B5, D-415, D-607 point 1).
- **A-11** Pause entre les côtés : absente de Figma / présente quand « Avec ».
- **A-12** Phases modifiables (libellés, poignées, croix actives) / D-608 point 6 « leur nombre est fixé ».
- **A-13** « + Mouvements » / « + En boucle » (D-629) pour AMRAP et For time.
- **A-14** À l'échec pour un mouvement en durée (AMRAP) / Max en Répétitions seulement (recette du 05/11).
- **A-15** Bloc d'un mouvement AMRAP réduit à Mode et De chaque côté / D-604, D-608 point 9, D-633 point 2.
- **A-16** EMOM : Durée totale et Récupération entre les mouvements (à la suite) absentes / MAJ du 04/11, Formats §10.
- **A-17** EMOM : « Tour n » et « Nombre de tours » en « À la suite » / D-532 (« T1… », « S1… », « Nombre de séries »).
- **A-18** EMOM : Condition d'arrêt et tableau par série absents du bloc / D-604, D-607 point 6.
- **A-19** Death By : Condition d'arrêt globale absente / D-604, Formats §12.
- **A-20** Death By : ordre du bloc et libellé « Répétitions de départ » / D-604 « Nombre de répétitions ».
- **A-21** For time : « sans limite » sur une ligne / « Sans limite » sur deux lignes (Hermann 03/12).
- **A-22** For time : Exécution avant Temps limite / Exécution en dernière ligne (15/11, 17/11).
- **A-23** For time : colonnes « Tour n » du buy-in / buy-out / « S n » (FT-4, FT-12).
- **A-24** For time : Rôle et Séries (avec Pause « — ») absents du bloc / D-604, décisions des 16 et 17/11.
- **A-25** HIIT, 30/30 : Récupération entre les mouvements dessinée / D-610 point 1 (Tabata seulement) ; l'étendre change la construction du circuit.
- **A-26** Renforcement : Nombre de répétitions, de séries, Pause absents du bloc / D-610 point 3.
- **A-27** À l'échec : Nombre de séries, Pause absents du bloc / Hermann 30/11 (constat G).
- **A-28** À l'échec : Cadence dessinée / D-604, D-607 point 2.
- **A-29** Superset : Séries, Nombre de répétitions, Pause absents du bloc / D-607 point 5.
- **A-30** AMRAP : ligne Durée dans le cadre des paramètres et « Repos après chaque tour de boucle » avant les tableaux / décision de Hermann du 16/11/2026 (registre ch07, « AMRAP — réglages conservés » : Durée ; Nombre d'AMRAP ; Repos entre deux AMRAP ; Repos après chaque tour de boucle). *Reclassé en phase 2* (classé « corriger » à l'audit).
- **A-31** AMRAP : colonne du buy-in « Tour 1 » / « Objectif » (référence Formats : « Lignes des buy-in : Objectif en Répétitions ou Durée » ; décision du 15/11 « Buy-in (Objectif) »). *Reclassé en phase 2* (correction faite puis annulée avant commit).
- **A-32** EMOM et Death By : ordre des paramètres (Exécution en 2e / 1re ligne) / D-359 (« dernière ligne « Exécution » »). *Reclassé en phase 2*.
- **A-33** Carte EMOM : durée calculée en noir (Figma) / durée du tour en bleu, réglable ; carte Death By : « À l'échec » (Figma) / durée de l'intervalle — réglage d'en-tête des Circuits porteurs (PRE-9 C.4, référence Formats §10 à §12, CE-FMT-03). *Reclassé en phase 2*.
- **A-34** For time : case vide du Temps limite « — » (Figma) / « Sans limite » (règle du clavier, Hermann 05/11 : « le Temps limite repasse à « Sans limite » »). *Reclassé en phase 2*.
- **A-35** EMOM et Death By : Intervalle « Global · 1’00’’ \| Variable » (paramètres, cellules, bloc du mouvement) / D-607 point 6 (intervalle de chaque série dans le tableau par série du bloc) et Formats §12 (« Intervalle propre » à chaque mouvement) : Figma déplace la saisie des intervalles variables ; à arbitrer avec A-18. *Reclassé en phase 2*.
- Points connus du prompt : ligne « Mode » de Tabata, HIIT, 30/30 ; « Durée totale » ; « Nombre de Tabata / Repos entre les cycles ».
- À signaler au designer : Fin de séance sans valeur sur 13635:24341 ; « (20 kg) » sous un mouvement « Sans » (13685:1528).

## Phase 2 — résolution

Avant chaque correction, la règle écrite applicable a été recherchée (registre ch07, référence Formats, commentaires de décision du code). Six points classés « corriger » à l'audit sont reclassés « À arbitrer » (A-30 à A-35) : une décision écrite les contredit.

| Écran / format | Correction | Commit | Test |
|---|---|---|---|
| Composition repliée (13531:24258 / 13635:24341) | « Compte à rebours » ; durée totale Inter Bold 18 ; frise de format sans la rangée de repères « 0 … durée » (page du format inchangée) | `b925cf5f8`, `895e20d91` | auditFigma0712 (écran 2) ; arbitrages0312 et CompositionScreen.test annotés |
| Déroulé (13818:24906) | cible des lignes en minutes et secondes (« S1 · 0′45″ ») ; colonne des durées inchangée | `7df64d2b8` | chronologyPresentation.d630 (attendus annotés) |
| Tableaux de tous les formats | unité sous le nom entre parenthèses (« (rép.) », « (durée) », « (rép. · bilatéral) ») | `66b373d38` | auditFigma0712 ; FormatModelScreen.c3 et tableauUnique annotés |
| Superset (13705:25289) | « Nombre de tours », valeur « 3 » | `bba30a405` | auditFigma0712 (écran 14) |
| Progression (13844:24930 / 13844:25132) | résumé « 3 séries · 2 mouvements » ; colonne « Série », lignes « Série n », sans poignée | `5e0354fbe`, `34ae88805` | auditFigma0712 (écran 15) ; mouvementsFormats0612 annoté |
| For time (13677:24309) | « Temps limite (optionnel) » (Formats §11) ; résumé « Buy-in · 3 tours · 2 mouvements » | `602ceb826` | auditFigma0712 (écran 11) |
| Exercice libre déplié (13531:24738 / 13543:24368 / 13574:24318, D-627) | Récupération sous le tableau ; « Paramètres avancés » repliable (De chaque côté, Cadence, résumé « De chaque côté · cadence 4″ ») ; tableau Variables « Série » \| Répétitions \| Charge \| Pause, lignes « Série n » ; croix inactive du tableau Identiques ; cadence « Autre · 4″ » ; option Variables à droite, sans nombre ni chevron ; « + Ajouter une série » ; phases « Phase » / « Phase n » | `b33784825`, `084ba0b63` | auditFigma0712 (écrans 4 à 6) ; d608 annoté |

Non corrigés (à arbitrer) : AMRAP (A-30, A-31), EMOM (A-32, A-33, A-35), Death By (A-32, A-33, A-35), For time « — » (A-34) et tous les points A-1 à A-29.

Classement de synchronisation : **classe A** (conformité à Figma, D-625, et aux règles écrites D-627, D-632, Formats §11) pour toutes les corrections ; aucune règle nouvelle (classe B) ; les contradictions sont en « À arbitrer » (classe C), sans promouvoir le code en règle. Aucun document modifié.

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur à chaque commit.
- `CompositionScreen.auditFigma0712.test.tsx` (nouveau) : un bloc par écran corrigé (écrans 2, 4, 5, 6, 11, 14, 15, tableaux), 11 tests verts.
- Suites des formats, de la feuille et de la Composition (`src/features/sessions/__tests__/CompositionScreen*`, `FormatModelScreen*`, `ExecutionParametersSheet*`, `WorkPhases*`, `FreeExercise*`, `ExerciseEditingPaths*`, `chronology*`, `src/shared/i18n`) : vertes, sauf 2 échecs préexistants connus (`CompositionScreen.r7` couleur de fond, `CompositionScreen.test` « composition-save-action » de la modale plein écran), présents avant la mission.
- Attendus modifiés : annotés et datés, ancienne valeur conservée (arbitrages0312, CompositionScreen.test, chronologyPresentation.d630, FormatModelScreen.c3, tableauUnique, mouvementsFormats0612, d608).
- Jest complet en une passe : non exécuté (mémoire du poste) ; suites ciblées ci-dessus.

## PRESERVE démontré

- Calculs, stockage, exécution : aucun fichier de `src/domain` modifié par les corrections (`git diff 5323fb47a..HEAD --stat -- src/domain` : vide).
- Feuille des paramètres hors exercice libre déplié : nouvelles options (`figmaColumns`, `labelled`, `handleHidden`, `advancedInline`) à défaut faux ; suite `ExecutionParametersSheet` verte.
- Page du format : frise avec ses repères (option `marks` à vrai par défaut) ; suites `FormatModelScreen*` vertes.
- Primitive native « De chaque côté » (menu iOS) inchangée.

## Vérifications restant à faire sur iPhone

1. Composition repliée : « Compte à rebours » ; durée totale en gras 18 ; frise d'un format sans « 0 … durée ».
2. Déroulé : « S1 · 0′45″ ».
3. Tableaux des formats : « (rép.) » / « (durée) » sous le nom.
4. Superset : « Nombre de tours  3 ».
5. Progression : carte « 3 séries · 2 mouvements » ; tableau Variables « Série » / « Série 1… » sans poignée.
6. For time avec buy-in : carte « Buy-in · 3 tours · 2 mouvements » ; « Temps limite (optionnel) ».
7. Exercice libre déplié : Récupération sous le tableau ; « Paramètres avancés » replié puis déplié ; tableau Série \| Répétitions \| Charge \| Pause ; « + Ajouter une série » ; Identiques avec croix grise ; cadence « Autre · 4″ » ; phases « Phase 1… ». Vérifier que les libellés « Série n » et « Phase n » tiennent dans leur colonne (largeur choisie : 64).

## PRESERVE / CHANGE / FORBIDDEN

| PRESERVE | CHANGE | FORBIDDEN |
|---|---|---|
| Calculs, stockage, modale de sélection des mouvements, exécution, Déroulé (hors libellé de cible), ce qui est conforme, tests existants | Lignes, champs, ordre, libellés, états des écrans listés | Primitive native remplacée, tests réécrits en masse, modèle de données ou calcul changé, point « à arbitrer » tranché |

## Fichiers modifiés

`git diff --stat 5323fb47a..HEAD` (corrections) et ce rapport.

## Commit final et état Git

Phase 1 : `5323fb47a` (rapport d'audit seul). Phase 2 : commits du tableau ci-dessus. Commit final : ce rapport complété (hash dans le compte rendu). Branche `recette/agenda-axe-20261124`, non poussée, aucune fusion, arbre propre.
