# Mission D-636 — Suppression d'une exécution depuis la synthèse

- Date : 2026-12-11 — branche `docs/planification-grille-creneaux` — commit de départ `6cb93c47b`
- Type : documentation + maquettes Figma (aucun fichier applicatif)
- Périmètre demandé : permettre de supprimer une exécution depuis l'écran de synthèse ; icône corbeille en haut à droite de la fenêtre, sans cercle, traits fins blancs, sur les écrans existants.
- Périmètre traité : icône ajoutée sur 7 écrans Figma (`1992:8718`, `13441:48061`, `13441:48253`, `13461:27870`, `13512:1329`, `4968:8055`, `4968:8105`) ; D-636 au registre (ch. 07) ; annotations datées dans CE-UI-08 et CE-T03-14 (ch. 13).
- Classe de synchronisation : B (évolution validée explicitement).

## Constats
- Pas de croix de fermeture sur la fenêtre (confirmé par Hermann).
- Aucun composant corbeille dans le fichier : icône dessinée en vecteur (5 tracés, 24×24, trait 1,25).
- Sur les deux écrans « Synthèse d'exécution », le cadre est clair (0,98) : le trait blanc y serait invisible, résolu par un fond circulaire gris foncé (85 %) derrière un trait blanc.

## Preuves
Relecture structurelle Figma (parent, position, nombre de tracés, fond du cadre supprimé). Rendu non vérifié visuellement (captures non téléchargeables). Aucun test applicable.

## Hypothèses non démontrées
Visibilité du trait blanc sur le cadre coloré (Terminée vert, Partielle orange, Arrêtée rouge) : non vue à l'écran.

## Non traité / hors périmètre
Alerte native non dessinée (cas standard iOS). Code non modifié ; le comportement (rien en base, désactivation du balayage) reste à développer. Numéro D-636 provisoire.

## À vérifier sur appareil réel
Alerte native, désactivation du balayage et du retour, absence de donnée dérivée après suppression.

## Fichiers modifiés
Registre ch. 07, contrats d'écran ch. 13, ce rapport.

## Complément 17:50
Sur demande de Hermann : fond circulaire 40 px ajouté derrière la corbeille (trait blanc conservé), marges 16 px haut et droite mesurées sur le cercle ; icône centrée (écart 0). Blanc 20 % sur cadres colorés, gris foncé 85 % sur les 2 écrans Exécution directe. Rendu non vérifié visuellement.

## Complément 17:55
Écrans « Synthèse d'exécution » (`4968:8055`, `4968:8105`) : déplacés puis supprimés sur demande de Hermann (anciennes versions). Aucun autre écran de synthèse d'exécution directe n'existe dans Figma. Contrat CE-T03-14 et registre annotés. Les autres documents (matrices, chapitre 06) citant ces nœuds sont des instantanés datés, non modifiés.
