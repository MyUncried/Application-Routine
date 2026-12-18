# Diagnostic — « + » de phase décroché de son bord au défilement (vue Plan au jour)

- **Mission** : diagnostic de la remarque de Hermann (17/12/2026, vidéo ScreenRecording_12-17-2026_23-14-27_1) : « Le bouton + se décroche du bord de sa phase ». Aucune correction (en attente d'arbitrage).
- **Branche / départ** : `programmes/lot-5-paliers-20261214`, `e324ad9e2`.

## Constat (vidéo, 2 s)

Programme « Judo Markus », phases A, B, C ; B (phase du milieu) sélectionnée. Défilement de la frise vers le début : le « + » est d'abord centré sur la jonction B/C ; quand ce bord approche du bord droit de la frise, le « + » s'arrête au bord droit de la frise (rayon + marge) et la carte B continue de glisser sous lui ; le « + » finit au milieu de la carte B.

## Cause

`ProgramPlan.tsx`, `DayPhaseAdd` : pour une phase autre que la dernière, `shift` borne le « + » à `view - half - DS.phaseInset` (« les autres restent dans la vue »). Ce blocage applique le **constat o** (cahier, point 111 : « Faire défiler pour que le bord droit de cette phase sorte de l'écran : le + reste collé au bord droit de la frise »). La dernière phase suit déjà le bord de sa carte (remarque d, commit `02f675846`).

Classement : la remarque contredit une règle déjà demandée (constat o) → arbitrage nécessaire (classe C tant que non tranché). Aucun fichier applicatif modifié.

## Proposition

A — le « + » suit toujours le bord droit de sa phase, comme pour la dernière phase, quitte à sortir de l'écran avec elle (le constat o est remplacé).
B — garder le blocage au bord de la frise (constat o), sans changement.

## Tests

Aucun test applicable (diagnostic, aucun code modifié).

## Correction (18/12/2026) — choix A de Hermann

- **Arbitrage** : Hermann répond « A » : le « + » suit toujours le bord droit de sa phase. Classe B (évolution validée) ; le constat o (point 111) est remplacé.
- **Départ** : `d07ddf2c2`.
- **PRESERVE** : position du « + » au repos (centré sur la jonction, mi-hauteur), calque débordant d'une demi-largeur, style, état inactif, action « Ajouter une phase après », « + » de la dernière phase. **CHANGE** : décalage du « + » d'une phase autre que la dernière pendant le défilement. **FORBIDDEN** : autres éléments de la frise, cadres, noms des phases, défilement.
- **Modification** : `ProgramPlan.tsx`, `DayPhaseAdd` — décalage `−défilement` pour toute phase sélectionnée ; le blocage au bord de la vue (`limit`, `lastEdge`, interpolation bornée) est retiré. Commentaire daté avec annotation du texte remplacé.
- **Tests** : `dayStrip.frise-jour.test.tsx` — nouveau test « choix A » (phase B de 35 jours dont le bord est hors de la vue au défilement 0 : décalage 0). Contre-épreuve : avec l'ancien code, le test échoue (−73 au lieu de 0). `npx jest -w 2 src/features/programs/__tests__/dayStrip.frise-jour.test.tsx` : 25/25 PASS. `eslint` sur les deux fichiers : 0 erreur ; `tsc` : aucune erreur sur ces fichiers.
- **Documentation** : `spec-d703.md`, entrée « Recette du 17/12/2026 — « + » d'une phase du milieu » ; cahier : point 111, nouvelle version.
- **Commit de code** : `ffe6b6e18`. Cahier mis à jour : version `1797586286-9e78` (point 111 v2, en-tête `ffe6b6e18`).
- **À vérifier sur iPhone** : vue Plan au jour, sélectionner une phase du milieu, faire défiler pour que son bord droit sorte de l'écran : le « + » reste sur la jonction et sort de l'écran avec elle.
- **Non traité** : Metro arrêté par le système (mémoire saturée), non relancé faute d'accord ; lignes `[migration 067]` toujours à relever.
