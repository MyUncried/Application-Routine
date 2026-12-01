# Mission 2026-12-01_AVANT-SEANCE-CENTRAGE-BLEU

## Identifiant et objectif
Demande de Hermann (01/12/2026 18:02) : « 3 écrans de démarrage d'une séance : centrer le cadre entre les boutons d'action en haut et en bas ; utiliser une couleur bleue neutre ; il ne doit pas y avoir de fond d'écran derrière le voile ».

## Branche et commit de départ
`docs/format-objet-unique`, départ `4eab348d`.

## Périmètre demandé / traité
Les trois écrans Figma « Avant la séance » (`8921:35275`, `13419:1329`, `12716:25405`) et l'écran de code correspondant. Interprétation retenue : édition Figma + alignement du code.

## Constats
- Code : voile bleu `#BFCBE0` déjà opaque (29/11) ; en mode complet, le cadre était ancré en bas (`bottomZone`) et non centré ; marges haute 12 / basse 20 inégales.
- Figma : voiles blanc 50 % + vert 35 % sur les couches d'exécution ; cartes vertes.

## Modifications réalisées
- Figma (fichier `G6RY5Ebhgwb4AHIOYDwwvg`) : voile renommé « Voile — bleu neutre » `#BFCBE0` 100 % ; carte `#3E5C8F` ; cadre accroché `#2F4A78` ; bloc décalé de +24 (écrans Douleur) et +8,5 (Enchaînement) : marges haute/basse égales (36 / 36 et 130,5 / 130,5) entre y = 89 et y = 802. Captures après modification relues.
- Code `src/features/execution/BeforeSessionScreen.tsx` : `centerZone` pour tous les modes, `bottomZone` supprimé, constante `BLOCK_GAP = 16` des deux côtés.
- Docs : DSF Avant la séance (annotation datée), registre D-612 (annotation). Classe B (présentation, aucune règle métier).

## Preuves et tests
`npx tsc --noEmit` : sans erreur. `npx jest src/features/execution` : 22 suites, 170 tests PASS.

## Hypothèses non démontrées
Les couches d'exécution restent présentes sous le voile dans Figma (invisibles, voile opaque) ; la teinte exacte du « bleu neutre » est une interprétation (question ouverte : aligner la teinte sur le bouton #0508E5, ou fond blanc).

## Hors périmètre / non corrigé
Autres écrans à thème vert (fin de séance D-613) ; documents de composition (annotations format-objet en attente de validation).

## À vérifier sur appareil réel
Centrage sur iPhone (insets haut/bas), liste longue (défilement), contraste du bouton sur le fond bleu.

## Fichiers modifiés
`src/features/execution/BeforeSessionScreen.tsx`, `docs/DSF-AVANT-SEANCE-2026-11-27.md`, `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`, ce rapport.
