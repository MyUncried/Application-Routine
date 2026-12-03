# Écran de fin de séance — fondu aligné sur l'écran de démarrage (01/12/2026, soir)

## Identifiant et objectif
Hermann : « Apparition / disparition de la page de synthèse de séance : est ce la même vitesse que pour la page de démarrage ? Si non, il faut l'aligner. »

## Branche et commit de départ
`fix/fin-seance-fondu` depuis `recette/agenda-axe-20261124` @ `bb687b326`.

## Constat
Non : l'écran de fin (`EndSessionScreen`) apparaissait et disparaissait instantanément (aucune animation), alors que l'écran de démarrage a un fondu de 300 ms.

## Modification
`ExecutionScreen.tsx` : `ScreenFade` (opacité Reanimated, `BEFORE_SESSION_FADE_MS` = 300 ms, mouvement réduit respecté) autour de l'écran de fin ; apparition en fondu ; après Enregistrer (enregistrement terminé), disparition en fondu puis sortie (`close`).

## Classe documentaire
Classe B (présentation) : D-627 précisé. Pas de test au cahier (visuel vérifié en direct).

## Preuves et tests
`npx tsc --noEmit` sans erreur ; `npx jest src/features/execution app` : voir livraison ; `ExecutionScreen.emom.pre11` vérifie l'hôte de fondu.

## Hypothèse non démontrée
Si le fondu de sortie était interrompu (écran démonté avant la fin), la sortie ne serait pas appelée ; cas non observé.

## À vérifier sur iPhone
Fin de séance : apparition en fondu ; Enregistrer : disparition en fondu, même vitesse que l'écran de démarrage.

## Commit final et état Git
Renseignés dans le message de livraison.
