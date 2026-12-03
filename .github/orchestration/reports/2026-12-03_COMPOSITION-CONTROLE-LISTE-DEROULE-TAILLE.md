# Mission — Taille du contrôle Liste | Déroulé (D-621, précision du 03/12/2026)

## Identifiant et objectif
`COMPOSITION-CONTROLE-LISTE-DEROULE-TAILLE` : donner au contrôle Liste | Déroulé de la zone de contexte de la Composition la hauteur des boutons d'action ronds (constat iPhone : contrôle pas assez haut).

## Branche et commit de départ
- Code : `recette/agenda-axe-20261124` (C:\Dev\KODJO-SERVE), départ `647f2d314`.
- Sources lues : `docs/planification-grille-creneaux` @ `581290744` — DSF `docs/DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md` §4 « Taille » ; registre ch. 07, D-621 et sa précision du 03/12/2026 ; Figma `13733:24539` / `13733:24547` (géométrie déjà reportée dans le DSF).

## Périmètre demandé / traité
Dimensions du composant existant `src/shared/ui/ListTimelineToggle.tsx` uniquement. Traité en totalité.

| Élément | Avant | Après |
|---|---|---|
| Contrôle | 146 × 30, rayon 15 | 160 × `dimensions.backAction.visualCircle` (38), rayon = hauteur / 2 |
| Pastille | 72 × 24 à (3, 3), rayon 12 | 82 × (hauteur − 6) = 32 à (3, 3), rayon 16 |
| Cercle de bascule | 20, à 2 | 28, à 2 de la pastille, centré verticalement |
| Symbole | 12 × 12 | 16 × 16 (mêmes tracés, échelle 16/12), centré dans le cercle |
| Libellés | Inter 13 | Inter 14 (Liste Semi Bold, Déroulé Regular), centrés verticalement |
| Écarts | « Déroulé » en absolu à x 85 | 5 cercle → Liste ; 10 pastille → Déroulé (x 95) ; marge droite 13 |
| Zone tactile | hitSlop 7 + 7 (30 → 44) | hitSlop 3 + 3 (38 → 44), calculé |

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** (démontré) : logique de bascule (`toggle` inchangé), `accessibilityRole="switch"`, `accessibilityState.checked`, `accessibilityValue`, libellés d'accessibilité, couleurs (`colors.surface`, `colors.background`, `textPrimary`, `textSecondary`), tracés des symboles (proportions identiques), `CompositionContextHeader.tsx` non modifié (ligne d'infos de 44 avec marges −6 : la hauteur de la zone de contexte est inchangée, le contrôle de 38 y est centré verticalement avec la durée, `alignItems: "center"`), boutons ronds non touchés. Test existant de la ligne d'infos (`height: 44`, `marginVertical: -6`, net 32) toujours vert.
- **CHANGE** : dimensions ci-dessus.
- **FORBIDDEN** (respecté) : aucun composant dupliqué, aucune donnée ni logique touchée, aucune primitive native remplacée.

## Constats
- La mission mentionne « deux zones de toucher (une par option) » : le composant existant n'a qu'une seule zone (un `Pressable` « switch » qui alterne). Conformément à « zones de toucher inchangées », rien n'a été modifié.
- Largeur 160 : « Déroulé » en Inter 14 occupe ~52 de large entre x 95 et la marge droite de 13 ; à vérifier sur iPhone qu'il n'est pas tronqué.

## Preuves et tests
- Nouveau : `src/shared/ui/__tests__/ListTimelineToggle.taille.test.tsx` (3 tests) — hauteur = `dimensions.backAction.visualCircle` et zone ≥ 44 ; pastille, cercle, symbole, libellés ; bascule Liste → Déroulé → Liste avec états annoncés.
- Assertions mises à jour (texte remplacé annoté et daté) : `CompositionScreen.arbitrages0312.test.tsx`, `CompositionScreen.test.tsx`.
- `jest` sur les trois suites : 450 réussis, 2 ignorés, 1 échec — T01-S10 (« modale plein écran… Démarrer »), échec antérieur connu, sans rapport.
- `tsc --noEmit` : OK. `eslint` sur les fichiers touchés : OK.

## Synchronisation code / documentation
Classe **A** (conformité) : le code rejoint la règle déjà écrite (DSF §4 « Taille », D-621 précision du 03/12/2026, branche docs). Aucun document modifié.

## Hypothèses non démontrées
Rendu réel (hauteur visuelle identique au bouton rond de retour, lisibilité) : non vérifiable par Jest.

## Non corrigé / hors périmètre
Aucun.

## À vérifier sur iPhone
1. Le contrôle a la même hauteur que le bouton rond de retour.
2. Il est centré verticalement avec la durée « ≥ 30’00’’ », sans chevauchement ni déplacement des autres éléments ; la zone de contexte garde sa hauteur.
3. Lisibilité des libellés en 14, « Déroulé » non tronqué.

## Fichiers modifiés
- `src/shared/ui/ListTimelineToggle.tsx`
- `src/shared/ui/__tests__/ListTimelineToggle.taille.test.tsx` (nouveau)
- `src/features/sessions/__tests__/CompositionScreen.arbitrages0312.test.tsx`
- `src/features/sessions/__tests__/CompositionScreen.test.tsx`
- ce rapport

## Commit final et état Git
Voir le commit « style(composition): contrôle Liste | Déroulé à la hauteur des boutons ronds (D-621) » sur `recette/agenda-axe-20261124` ; arbre propre après commit, rien poussé.
