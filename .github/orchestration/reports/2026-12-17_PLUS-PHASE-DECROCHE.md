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
