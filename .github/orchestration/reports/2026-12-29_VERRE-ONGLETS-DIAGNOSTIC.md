# VERRE-ONGLETS-DIAGNOSTIC — effet d'appui du verre natif absent dans les écrans des onglets

- Objectif : confronter l'analyse indépendante (ChatGPT, commit de référence ee34f8bb6) au code et aux node_modules installés ; diagnostic en lecture seule (aucun fichier applicatif modifié).
- Branche / commit de départ : integration/fortime-programmes-20261211 @ ee34f8bb6 (arbre propre, aucune différence locale).
- Versions installées (jonction node_modules) : expo-glass-effect 57.0.1, expo-router 57.0.16, react-native 0.86.2, react-native-screens 4.26.2, react-native-gesture-handler 2.32.0, react-native-reanimated 4.5.1, expo-modules-core 57.0.13 — identiques au package-lock examiné ; aucun dossier patches/.

## Constats (code)
- Profil › Modifier le profil (`src/features/preferences/ProfileEditScreen.tsx:291`) rend `TabbedScreen`, sans bouton Retour ni `HeaderGlassButton` : l'observation « non » sur cet écran ne porte sur aucun bouton rond ; elle est retirée du classement. Seul cas d'échec retenu : Retour du tableau de bord (`FixedHeader`).
- Composition : modale plein écran seulement depuis une carte du catalogue (`compositionRoutePresentation.ts`, `creationRouteOptions`) ; depuis « Créer », écran poussé dans la pile racine, donc sous la surface principale (même racine que les onglets, reconnaisseur racine RNGH déjà posé par le bouton flottant), sans le fondu des onglets.
- Mécanismes B (reconnaisseur racine RNGH sur la surface, `RNGestureHandlerManager.mm:278-345`) et C (fondu d'opacité `TabScreenTransition`) présents dans le code ; causalité non démontrée (comportement interne d'UIKit).

## Classement
- Démontré : l'écart Profil (pas de bouton) ; le même composant partout ; versions identiques.
- Plausibles : B (racine RNGH), C (fondu d'onglet), branche native des onglets (détachement).
- Écartés : gestionnaire de touchers RN, gestes de retour de pile (pile à un écran), moment d'application de l'effet (essai de recréation).

## Premier essai recommandé (sans code)
Composition ouverte par « Créer » (écran poussé, racine commune avec RNGH, sans fondu d'onglet) : effet présent ⇒ B écarté, cause propre aux onglets (C ou branche des onglets) ; effet absent ⇒ B fortement incriminé (C et onglets écartés). Puis, selon le cas : essai 1 de l'analyse (GestureDetector ajouté dans une Modal neuve) ou essai 2 (`fadeScreenLayout`).

## Tests
Aucun test applicable (diagnostic en lecture seule).

## À vérifier sur iPhone
L'essai ci-dessus, appui au centre du rond.

## Fichiers modifiés
Ce rapport seul.

## Résultats sur iPhone (29/12/2026)
- Composition ouverte par « Créer » (écran poussé, racine commune) : le rond grossit ⇒ racine RNGH écartée.
- Fondu des onglets retiré provisoirement (725543c98) : l'animation du bouton apparaît ⇒ fondu d'onglet en cause.
- Correction f19f4f369 : fondu rendu par un voile (couleur du fond du navigateur, opacité 1 → 0) au-dessus de l'écran ; l'écran n'est plus sous une vue à opacité animée. Tests TabScreenTransition, TabsLayoutSearch, TabsOverlayHost verts. À vérifier sur iPhone : effet d'appui sur le retour du tableau de bord et fondu d'arrivée inchangé.
