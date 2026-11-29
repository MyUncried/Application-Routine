# Claude Code — carte d'exercice de Composition à deux lignes (29/11/2026)

Mission : appliquer D-582 (chapitre 07 de `docs/Specifications-fonctionnelles/`, branche `docs/planification-grille-creneaux`, à lire sans la fusionner) et `docs/DSF-CARTE-EXERCICE-DEUX-LIGNES-2026-11-29.md`. Référence Figma : composant « DSF / Cards / Exercice — Composition » (`11810:2159` ; variantes `11810:2102` Hors circuit, `11810:2132` Dans un circuit) et colonne « Essai B » du board « Essai — Carte d'exercice (deux lignes) » (`13453:27743`). Écran de contrôle : Composition séance — Standard (`8328:28605`). Lis aussi `docs/AGENTS.md` (Expo v57 : lire les docs versionnées avant de coder) et `CLAUDE.md`. Commit dédié, sans fusion.

Principe : la carte d'exercice de la Composition passe de trois lignes (72 pt) à deux lignes (56 pt). Seul le rendu change ; modèle, stockage, calculs, gestes et accessibilité restent.

À faire dans `OccurrenceCard` (`src/features/sessions/OccurrenceCard.tsx`) :
1. Gabarit : hauteur 56 (`OCCURRENCE_CARD_HEIGHT`), photo 48 × 48 à 4/4, pictogramme de nature centré, texte dès x60 ; rayon, liseré (0,75 hors circuit, 0,5 en circuit/cycle), fond, pictogramme noir/gris inchangés.
2. Ligne 1 : nom (SemiBold 15, une ligne, tronqué), et à droite le rôle « Buy-in » / « Buy-out » (Regular 12, gris clair) quand il existe. Plus de niveau.
3. Ligne 2, à gauche : « N × prescription » (nombre de séries puis cible ; vérifier que `formatOccurrencePrescription` le fournit déjà, sinon n'ajouter que ce préfixe sans changer les règles de la prescription : jamais « ≈ » ni « ≥ », incrément avec unité, formats `S″` / `M′SS″` / `Hh MM′`), Regular 13, gris foncé `#3F434F`, pas de gras ; juste après (6 pt) l'indicateur de changement de côté si « Avec ». Conserver les tons « incomplet » et « à vérifier » existants.
4. Ligne 2, à droite : durée de récupération (Regular 12, gris clair) puis sablier 13 × 13, bas sur la ligne de base du texte, seulement s'il y a une récupération.
5. Ne plus afficher niveau, catégorie ni zones corporelles dans la carte ; retirer leur rendu et leurs styles. Les propriétés du composant (`level`, `category`, `bodyZones`) ne sont plus lues par la carte : les retirer de l'interface si plus aucun appelant n'en a besoin, sinon les laisser sans effet et le signaler.
6. Mise en page : rails, aplat de Circuit et pastilles se calculent depuis la mise en page réelle (D-435) ; ne rien recopier des valeurs des écrans Figma. L'axe du rail et des repères passe par le centre de la photo (photo de 48 : axe à 24 dans la séquence, au lieu de 32 avec 64) ; chaque segment relie le bas d'un repère ou d'une photo au haut du suivant. Écrans de référence recalés : `8328:28605` (Standard), `8328:29270` (placement), `10744:20108` (Cycle). Vérifier qu'aucune constante liée à 72 pt ne subsiste (`CompositionScreen`, `compositionRail`, glissement, placement).

Baseline gelée :
- PRESERVE : modèle et stockage, `formatOccurrencePrescription` (règles), gestes (appui, appui long, glissé, déplacement, placement), accessibilité (libellé annoncé, rôles), options glissées, bordures, pictogrammes, Circuit et Cycle, Points d'arrêt, Récupérations, tests hors ceux de l'ancienne présentation.
- CHANGE : présentation de `OccurrenceCard` (deux lignes, 56 pt, photo 48), suppression de niveau/catégorie/zones à l'écran, constantes de hauteur et leurs usages.
- FORBIDDEN : remplacer une primitive native par une imitation, toucher aux calculs ou au stockage, réécrire les tests en masse. Tout besoin hors périmètre → `SCOPE_EXPANSION_REQUIRED`.

Accessibilité : le libellé annoncé de la carte continue de dire le nom, la prescription, le côté et la récupération ; ne pas perdre d'information annoncée parce qu'elle n'est plus affichée (niveau, catégorie, zones) sans le signaler dans le rapport comme À CLARIFIER.

Tests : deux lignes seulement (pas de niveau, catégorie, zones) ; « N × prescription » et formats ; indicateur de côté après la prescription et absent avec « Sans » ; rôle Buy-in/Buy-out à droite de la ligne 1 ; récupération et sablier à droite de la ligne 2, absents sans récupération ; nom tronqué sans chevaucher le rôle ; hauteur 56 ; rails et aplat calculés sans constante de 72. Une suite verte ne remplace pas la validation sur iPhone.

Livraison : classe de synchronisation A (le code rejoint D-582). Rapport de mission dans `.github/orchestration/reports/` avec PRESERVE / CHANGE / FORBIDDEN démontrés, commit, état Git. À vérifier sur iPhone : lisibilité des deux lignes en gris, nom long tronqué, rôle Buy-in à droite, sablier aligné sur le texte, rails et aplat de Circuit alignés sur les cartes de 56 pt, gestes de déplacement et de glissé.
