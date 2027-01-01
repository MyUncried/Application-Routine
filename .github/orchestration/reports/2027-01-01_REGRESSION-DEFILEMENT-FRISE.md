# 2027-01-01 — REGRESSION-DEFILEMENT-FRISE

## Mission
Régression signalée par Hermann (01/01/2027, « Modifier le programme », Programme libre — 8 semaines, frise au jour) : « Régression : si le contenu n'est pas visible sur tout l'écran il doit normalement glisser vers le haut jusqu'au contrôle segmenté, puis se figer et continuer de glisser vers le haut sous la frise. » Indice : « lorsque j'ouvre le programme rien ne glisse, mais que lorsque je crée un palier, le contenu glisse comme attendu ».

- Branche : integration/fortime-programmes-20261211 ; départ 937b9282a (+ commits ultérieurs de l'autre session, fetch/ff-only).
- Périmètre demandé : cause, attribution, correctif ciblé, test ; identification des capsules sous la dernière routine.
- Périmètre traité : idem.

## Constats
- Le défilement de la page est coupé quand `contentFits` est vrai (recette du 25/12, L : « ne doit pas défiler si tout le contenu tient »). `contentFits` compare le bas naturel du contenu à la hauteur visible augmentée de `bottomReserve`, qui vaut 0 quand « Enregistrer » est masqué (décision du 19/12 sur le glissement sous le plan).
- Or la zone basse (`PrimaryActionZone`, dégradé) reste toujours posée ; seul le bouton est masqué (`SaveFade`). Un contenu qui finit sous ce dégradé est voilé (capture : « Ajouter des paliers » éclairci, coupé) mais compte comme « tient » → ni défilement ni figeage.
- Créer un palier rend « Enregistrer » visible → `bottomReserve` > 0 → le contenu ne « tient » plus → le défilement et le figeage reviennent. Cohérent avec l'indice de Hermann.

## Attribution (historique)
- Mécanisme introduit : 3c7d6900d (25/12/2026, recette L, `contentFits` avec `bottomReserve`) combiné à e19e8c8d1 (19/12, réserve nulle sans « Enregistrer »). Défaut latent depuis le 25/12 : **plausible → démontré par lecture du code et l'indice de Hermann** (non reproduit sur appareil).
- Détection : 01/01/2027, programme dont la carte de routine sélectionnée finit juste dans la bande du dégradé.
- Carte de routine (752d505e8, 937b9282a) : hauteur totale inchangée (134 avant/après pour une routine sans ligne de séances) — non attribuée. Lots replan (46f006054) et adhérence (8c5390836) : ne touchent pas ce calcul — non attribués.

## Modification
- `src/features/programs/ProgramSheetScreen.tsx` : `contentFits` utilise la hauteur de la zone basse (`actionZone.scrollReserve − marge haute`) que « Enregistrer » soit visible ou non. `bottomReserve` (réserve de défilement, règle du 19/12) inchangé. Ancienne règle conservée en commentaire.
- `src/features/programs/__tests__/ProgramScreens.test.tsx` (test « L ») : « Enregistrer » masqué, contenu finissant sous la zone basse → défilement actif et hauteur minimale jusqu'au plan figé.

## Preuves et tests
- Le nouveau cas échoue sans le correctif, passe avec.
- Jest (--maxWorkers=2) : ProgramScreens + dayStrip.frise-jour : 141/141.
- tsc : aucune erreur sur les fichiers ; eslint : 0 erreur (10 avertissements existants).
- Pas de contrôle du rendu.

## Capsules sous « Footing 45 min »
Séances replanifiées (D-721) : chaque « Replanifier » crée une routine ponctuelle d'un jour rattachée au programme (`replacesSlot`), que la frise affiche comme une routine à part entière : une ligne par séance, barre d'un jour (capsule trop étroite pour le nom) et point d'occurrence. Aucune décision ne traite leur affichage dans la frise (spécifications D-721 et adhérence muettes) : classe C, non corrigé, à soumettre à Hermann.

## Hypothèses non démontrées / vérifications sur iPhone
- Non vu sur l'iPhone : ouvrir le programme, toucher une routine dont la carte finit en bas de l'écran → la page glisse jusqu'au contrôle segmenté, se fige, la carte continue sous la frise.

## Cahier
Aucune ligne existante ne décrit ce comportement figé (recherche dans la dernière copie locale) ; défilement déjà recetté : pas de nouvelle ligne.

## Fichiers modifiés
- src/features/programs/ProgramSheetScreen.tsx
- src/features/programs/__tests__/ProgramScreens.test.tsx
- .github/orchestration/reports/2027-01-01_REGRESSION-DEFILEMENT-FRISE.md

## Commit final et état Git
Voir le message de retour (commit commun code + rapport).
