# Claude Code — vue Déroulé : la chronologie de la séance (03/12/2026)

Mission : développer l'option **Déroulé** du contrôle Liste | Déroulé de la Composition, décision D-630 (chapitre 07 de `docs/Specifications-fonctionnelles/`, branche `docs/planification-grille-creneaux`, à lire sans la fusionner) et DSF § 8 (`docs/DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md`). Écran de référence Figma (page Prototype MVP, rangée des écrans de Composition) : « Composition — Déroulé (chronologie de la séance) » `13818:24906` ; composant du contrôle : « Contrôle — Liste / Déroulé (déroulé sélectionné) » `13819:24940`. L'écran Figma est la cible : à développer tel que dessiné (D-625). Lis aussi `docs/AGENTS.md` (Expo v57) et `CLAUDE.md`. Commit dédié, sans fusion.

## Réutiliser l'existant (ne rien redévelopper)
- **Données** : `expandStructure` (`src/domain/sessions/planExpansion.ts`, types `PlanStep`, `PlanContext`, `PlanCycleContext`, `PlanCircuitContext`) donne déjà la suite ordonnée des étapes, cycles et circuits développés, séries et côtés, formats, points d'arrêt. Durées et totaux : `calculations.ts` et `formatTimeline.ts` (`modelTimeline`, `compactBlockDuration`). Résumés de format : `formatSessionSummary.ts`. Aucune règle de calcul nouvelle, aucun changement de stockage.
- **Écran** : `CompositionScreen.tsx` et `CompositionContextHeader.tsx` (zone de contexte, titre, total, action « Enregistrer »), `SessionViewToggle` / contrôle Liste | Déroulé existant (D-621, `SegmentedControl`, `ListGridToggle`), couleurs des formats (`formatModelColors` dans `FormatsWindow.tsx`), `src/shared/ui/tokens.ts`. Durées : le formateur sexagésimal existant (`1’00’’`, `45’’`). Police chronomètre Roboto Condensed (déjà au code).
- Seule vraie nouveauté : la **liste de la chronologie** (composant de lignes et de titres de bloc) et l'état « Déroulé sélectionné » du contrôle.

## À faire
1. **Contrôle** : deux options. Déroulé sélectionné = pastille blanche à droite, sans cercle ni symbole ; Liste sélectionnée = comportement actuel (symbole qui bascule liste condensée / illustrations). Taille inchangée (160 × 38). L'état choisi est conservé pendant la composition.
2. **Corps en mode Déroulé** : la zone de contexte, le titre, le total (« ≈ 1h 19’40’’ ») et l'action « Enregistrer » restent ceux de la Composition. Plus de rail, de cartes ni de bouton flottant « + ». Liste défilante en lecture seule : un appui sur une ligne ne fait rien ; pas de glisser ni de glissement latéral.
3. **Contenu** : une ligne par étape de `expandStructure`, dans l'ordre d'exécution : compte à rebours initial, séries et pauses de chaque exercice, formats (AMRAP : buy-in et tours ; EMOM : un intervalle par ligne « I1 · Squat 10 @8 kg · Fente 5×2 » ; autres formats selon leur déroulé existant), circuits tour par tour, cycles par passage, récupérations, repos entre les tours, points d'arrêt, fin de séance.
4. **Titres de bloc** en capitales, 12 pt Semi Bold, couleur du format : exercice à séries (« Mobilisation du genou · 2 séries », pas de titre s'il n'a qu'une série), format (« EMOM · 6 intervalles · 2 mvts dans chaque », « AMRAP · 5’00’’ »), circuit (« Circuit B · passage 1 / 3 »), cycle (« Cycle A · passage 1 / 2 »).
5. **Lignes** : 40 de haut, barre verticale 4 × 24 à gauche (couleur du format ; circuit : bleu de sélection ; exercice standard : la couleur d'exercice existante, à défaut `#5F9E8A` du Figma), libellé 15 pt (série en Semi Bold noir, prescription en gris `#5A5A63`), durée à droite en Roboto Condensed 13 (Bold noir pour une étape travaillée, gris pour les lignes grises). Cible en répétitions : durée estimée avec « ≈ », comme les cartes. Lignes grises (barre `#E4E4E8`, texte gris) : compte à rebours, pauses, récupérations, repos entre les tours, point d'arrêt (sans durée), fin de séance. Marges latérales 24 ; durées alignées sur le bord droit à 24.
6. **Aucune heure de début à gauche** : elle n'a de sens que pour une occurrence planifiée.
7. **Accessibilité** : chaque ligne lue « libellé, durée » ; titres de bloc annoncés comme en-têtes ; contrôle annoncé avec son option sélectionnée.
8. **Performance** : liste virtualisée (`FlatList`), séance longue (cycles et circuits développés) sans ralentir la bascule.

## Baseline gelée
- PRESERVE : mode Liste et ses deux états (D-621), carte, rail, glisser-déposer, calculs, stockage, développement du plan, formats, clavier, modales, exécution.
- CHANGE : état « Déroulé sélectionné » du contrôle ; nouvelle vue chronologie.
- FORBIDDEN : toucher aux calculs ou au moteur de développement, remplacer une primitive native par une imitation, réécrire les tests en masse, ajouter une heure de début. Tout besoin hors périmètre → `SCOPE_EXPANSION_REQUIRED`.

Tests : séance avec exercice à séries, EMOM, circuit de 3 tours, AMRAP, cycle de 2 passages, point d'arrêt : l'ordre et les durées de la vue correspondent au développement du plan ; total identique à celui de la zone de contexte ; aucune heure à gauche ; bascule Liste ↔ Déroulé sans perte de l'état de la composition ; séance vide : message d'état vide existant. Une suite verte ne remplace pas la validation sur iPhone.

Livraison : classe de synchronisation A (le code rejoint D-630). Rapport de mission dans `.github/orchestration/reports/` avec PRESERVE / CHANGE / FORBIDDEN démontrés, commit, état Git. À vérifier sur iPhone : lisibilité des lignes et des durées, couleurs par format, défilement fluide d'une longue séance, bascule Liste ↔ Déroulé.

---

# Texte à coller dans le cahier de recette

**Composition — vue Déroulé : la chronologie de la séance (D-630)**

Problème : l'option « Déroulé » du contrôle ne montre pas la séance dans l'ordre où elle sera exécutée.

Correction : l'option Déroulé affiche, en lecture seule, la suite ordonnée des étapes (séries, pauses, formats, circuits tour par tour, cycles, récupérations, points d'arrêt) avec la durée de chacune et le total ; pas d'heure de début à gauche.

Détail : décision D-630 du registre des décisions, écran Figma « Composition — Déroulé (chronologie de la séance) » ; consignes de développement dans `docs/PROMPT-CLAUDE-CODE-DEROULE-CHRONOLOGIE-2026-12-03.md`.
