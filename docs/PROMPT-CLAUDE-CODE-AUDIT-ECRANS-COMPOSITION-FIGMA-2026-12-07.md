# Claude Code — audit écran par écran de la Composition (formats, exercice libre, Déroulé) et résolution des écarts avec Figma — 07/12/2026

Mission : comparer **chaque écran Figma** listé ci-dessous au **code développé** (rendu et comportement), consigner **tous les écarts**, puis **les résoudre** en alignant le code sur Figma (D-625 : les écrans Figma sont la cible). Lis `docs/AGENTS.md` et `CLAUDE.md`. Fichier Figma `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP ». Ce prompt **remplace** `docs/PROMPT-CLAUDE-CODE-MOUVEMENTS-REPLIES-DEPLIES-2026-12-06.md`, dont il reprend les règles ; il l'étend à tous les écrans.

## Règles de décision
- **Figma = cible** pour les lignes, champs, ordre, libellés, états et présentation : tout écart de ce type est **corrigé**.
- **Une différence visuelle ne crée pas de règle métier** (règle de synchronisation code / documentation). Si Figma montre un champ ou un comportement qui contredit une décision écrite (registre des décisions chapitre 07 : D-604, D-607, D-608, D-610, D-623, D-624, D-630, D-631, D-632, D-633 ; référence `docs/KODJO-Formats-entrainement-2026-11-02.md`), **ne corrige pas** : consigne l'écart dans la section « À arbitrer » du rapport (écran Figma, règle écrite, code, ce que le code fait aujourd'hui). Exemples déjà connus, **à ne pas trancher** : Tabata, HIIT, 30/30 — ligne « Mode » dessinée alors que la décision impose la Durée seule ; ligne « Durée totale » absente de Figma alors que la documentation la place en dernière ligne ; « Nombre de Tabata / Repos entre les cycles » décidé (D-607) mais ni dessiné ni développé.
- Règles communes déjà décidées, à appliquer partout : charge sous la valeur en petit entre parenthèses (« (20 kg) »), **uniquement si la charge est « Avec »**, sinon aucune ligne (D-610, D-633) ; dans le bloc déplié d'un mouvement, **Charge précède « De chaque côté »** (D-633) ; option sélectionnée **à droite** dans tous les contrôles segmentés ; Progression selon D-632 (carte repliée : répétitions par série, charge dessous, aucune pause ; aucune pause globale ; tableau Identiques / Variables Répétitions / Charge / Pause ; pas d'ajout, suppression ni déplacement de série en Variables) ; formats et exercice libre sont des objets (D-631) ; Déroulé = chronologie sans heure (D-630).
- **Récupération et vocabulaire (D-634, 10/12/2026) :** la « Récupération après l'exercice » est une ligne des **paramètres globaux du format**, jamais d'un bloc de mouvement ; exécutée une fois après le dernier mouvement, hors chronomètre, autorisée dans tous les formats ; facultative, sans valeur par défaut, affichée « — » (comme la Pause entre les mouvements). « Récupération entre les mouvements » s'appelle « Pause entre les mouvements » ; « Repos après chaque tour de boucle » de l'AMRAP s'appelle « Repos entre les tours ». Les écrans Figma sont mis à jour dans ce sens ; un écart avec D-634 est à corriger dans le code.
- **Primitives natives** : ne remplace aucune primitive native (menu « De chaque côté » iOS, roulettes). Le clavier ne masque jamais le champ saisi. 5 mouvements au plus par format.

## Écrans à auditer (page « Prototype MVP », rangée des écrans de Composition)
| Écran Figma | Nœud |
|---|---|
| P-Formats — Choix du format, deux colonnes | 9977:19613 |
| Exercice, format et circuit repliés (déroulé affiché / masqué) | 13531:24258 / 13635:24341 |
| Composition — Déroulé (chronologie de la séance) | 13818:24906 |
| Exercice libre déplié, séries variables / identiques | 13531:24738 / 13543:24368 |
| Paramètres avancés dépliés (phases : même tableau) | 13574:24318 |
| Format AMRAP déplié ; Paramétrage d'un exercice du format AMRAP (modale) ; Buy-in déployé : paramètres d'un exercice libre | 13590:24362 ; 13608:24324 ; 13627:24347 |
| Format EMOM déplié dans un circuit ; mouvement déployé | 13531:24564 ; 13650:24348 |
| Format Death By déplié | 13664:24286 |
| Format For time déplié ; mouvement du buy-in déployé ; mouvement en boucle déployé | 13677:24309 ; 13685:1333 ; 13685:1528 |
| Format Tabata déplié, mouvement déployé | 13703:24378 |
| Format HIIT déplié, mouvement déployé | 13706:24547 |
| Format 30/30 déplié, mouvement déployé | 13705:24401 |
| Format Renforcement déplié, mouvement déployé | 13705:24627 |
| Format À l'échec déplié, mouvement déployé | 13705:24858 |
| Format Progression déplié, mouvement déployé — séries variables / séries identiques | 13844:24930 / 13844:25132 |
| Format Superset déplié, mouvement déployé | 13705:25289 |

L'ancien écran « Format Progression déplié, mouvement déployé » (13705:25071) est **remplacé** par les deux écrans Progression ci-dessus : ne pas le suivre.

## Méthode
1. **Phase 1 — audit, avant toute correction.** Pour chaque écran : lis-le dans Figma (outils Figma si disponibles : capture et contexte de design du nœud), rends l'écran correspondant du code, et dresse dans le rapport un tableau **élément | Figma | développé | écart (aucun / absent / en trop / ordre / libellé / état / comportement) | classement (corriger / à arbitrer)**. Couvre la carte repliée, le bloc déplié, les paramètres globaux, les tableaux, les contrôles, les états (identiques / variables, avec / sans charge), les actions et les libellés. Commite le rapport d'audit seul avant de corriger.
2. **Phase 2 — résolution.** Corrige les écarts classés « corriger », **un commit par format ou par écran**, en réutilisant les composants existants (`FormatModelScreen.tsx`, tableau Identiques / Variables de l'exercice libre, `planExpansion.ts`, `calculations.ts`, `formatTimeline.ts`, `formatSessionSummary.ts`). Pas de réécriture ni de nouveau composant si un existant convient.
3. **Phase 3 — preuve.** Un test par écran qui vérifie les lignes et leur ordre ; tests de non-régression des calculs et du stockage. Une suite verte ne remplace pas la validation sur iPhone : liste dans le rapport, écran par écran, ce que Hermann doit vérifier sur appareil.

## Baseline gelée
- **PRESERVE** : calculs, stockage, modale de sélection des mouvements, exécution, Déroulé, tout ce qui est déjà conforme, les tests existants.
- **CHANGE** : lignes, champs, ordre, libellés, états et règles d'affichage des écrans listés.
- **FORBIDDEN** : remplacer une primitive native, réécrire les tests en masse, changer le modèle de données ou une règle de calcul, trancher un point classé « à arbitrer ».
- Tout besoin hors périmètre : `SCOPE_EXPANSION_REQUIRED` ; toute substitution de composant : `CHANGE_REQUEST_REQUIRED`.

## Livraison
Rapport de mission dans `.github/orchestration/reports/` (`2026-12-07_AUDIT-ECRANS-COMPOSITION.md`) : tableaux d'audit par écran, écarts corrigés (commit), section « À arbitrer », PRESERVE / CHANGE / FORBIDDEN démontrés, tests, vérifications restantes sur iPhone, commit final, état Git. Ne fusionne rien. Synchronisation code / documentation : classe A pour la conformité à Figma et aux règles écrites ; toute règle nouvelle ou contradictoire : classe C, « À CLARIFIER », sans promouvoir le code en règle.

---

# Texte à coller dans la session Claude Code

Il reste de nombreux écarts entre Figma et la solution développée pour la Composition (formats, exercice libre, Déroulé). Lis docs/PROMPT-CLAUDE-CODE-AUDIT-ECRANS-COMPOSITION-FIGMA-2026-12-07.md (branche docs/planification-grille-creneaux, sans la fusionner) et exécute-le : audit écran par écran de tous les écrans Figma listés (tableau élément / Figma / développé / écart, rapport commité avant toute correction), puis résolution des écarts en alignant le code sur Figma, un commit par format ou écran, avec un test par écran. Là où Figma contredit une décision écrite (par exemple le Mode du Tabata, la Durée totale, le Nombre de Tabata), ne tranche pas : consigne-le dans « À arbitrer ». Applique les règles communes (charge entre parenthèses seulement si Avec, Charge avant De chaque côté, Progression D-632, option sélectionnée à droite). Rapport de mission dans .github/orchestration/reports/, sans fusion.
