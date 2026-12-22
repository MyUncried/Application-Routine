# Mission DOC-COMPOSITION-FORMATS-RAIL — 20/12/2026

- **Identifiant et objectif** : DOC-COMPOSITION-FORMATS-RAIL ; reporter dans la documentation les décisions de présentation des formats dans le rail (D-720) et rédiger le prompt Claude Code. Type : documentation, aucun fichier applicatif.
- **Branche et commit de départ** : `feat/composition-formats-rail-20261221`, créée depuis `origin/integration/fortime-programmes-20261211` (HEAD `81b90523d`) ; documentation d'abord rédigée sur `docs/composition-formats-rail-20261220` (commit `541eab6`), reportée par cherry-pick.
- **Périmètre demandé** : reporter les décisions dans la documentation, valables pour tous les formats ; préparer le développement.
- **Périmètre traité** : spécification de la présentation, entrée D-720 au registre, annotation de la navigation de D-608 (document des formats et registre), entrée d'index, prompt Claude Code.
- **Constats** : le numéro D-673 était déjà pris sur la branche d'intégration, la décision est renumérotée D-720 ;  la présentation en rail n'était documentée nulle part sur `main` ; la navigation de D-608 (page globale, modale) est remplacée pour ces formats ; le prompt du 25/11/2026 reste un historique de mission livrée, non modifié.
- **Preuves et tests** : sans objet (documentation). Contrôle de présentation des fichiers Markdown et des liens relatifs effectué.
- **Hypothèses non démontrées** : (1) l'ancien prompt du 25/11/2026 n'est pas retouché ; (2) les paramètres globaux des formats autres que le For time ne sont pas détaillés, la spécification renvoie à leurs paramètres existants ; (3) la conservation de la valeur de récupération et de son effet découle de la demande de ne rien changer aux règles, la réintégration étant un second lot.
- **Modifications réalisées** : voir « Fichiers modifiés ». Classe B (évolution validée) au sens de la règle de synchronisation code / documentation.
- **Éléments non corrigés ou hors périmètre** : récupération dans le « + » de la composition ; variantes « En alternance » du Tabata, du 30/30 et du HIIT ; variantes 30/30 et HIIT = Tabata sans écran dédié ; chapitres 08 et 13 non repris (aucune formulation contraire trouvée par recherche ciblée).
- **Vérifications restant à effectuer sur appareil réel** : ergonomie des tiroirs ; saisie du temps limite au clavier avec « Aucun ».
- **Fichiers modifiés** : `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md` (nouveau), `docs/PROMPT-CLAUDE-CODE-COMPOSITION-FORMATS-RAIL-2026-12-20.md` (nouveau), `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`, `docs/KODJO-Formats-entrainement-2026-11-02.md`, `docs/INDEX.md`, ce rapport.
- **Complément du 21/12/2026** : spécification et prompt mis à jour sur l'état final des écrans (Death by, Superset, Renforcement, Progression, À l'échec, Tabata) ; vérification de ces écrans contre la spécification de référence encore à faire.
- **Commit final et état Git** : voir le message de livraison.

## Mise à jour du 22/12/2026
Écran Figma « Format AMRAP — paramètres globaux (tiroir) » dessiné ; écrans des formats réorganisés en trois rangées sans chevauchement (rail, For time, autres formats). Spec §3 et §10 mises à jour. Aucun test applicable (documentation et Figma). Vérification sur appareil : non applicable.
- 22/12/2026 : gestes de la carte de format dissociés (appui sur la carte = mouvements ; bouton Réglages = tiroir global, état foncé ton sur ton) ; spec §2 et prompt mis à jour ; écrans Figma des tiroirs ouverts mis à jour. Aucun test applicable.
- 22/12/2026 : carte « Mouvements exécutés » pleine largeur, options en colonne, récupération intégrée (For time, AMRAP, Death by, Tabata, Progression, Renforcement, À l’échec) ; spec §3 et §6, prompt. Aucun test applicable.
- 22/12/2026 : modale des dates du programme, thème de couleurs (la ligne monte, la liste s'affiche entière, la ligne redescend à la sélection) : spec Programme-catalogue-creation-configuration + prompt Claude Code.
- 22/12/2026 : carte compacte (bas coloré, photos 44 px à gauche), bouton Réglages actif sur le signe seul, transitions de pliage en tiroirs : Figma, spec §2, prompt Claude Code.
- 22/12/2026 : carte compacte révisée (deux fonds, pastilles Buy-in/tours/Buy-out, 3 photos max avec +n en surimpression, boucle prioritaire) : Figma, spec §2, prompt.
- 22/12/2026 : carte compacte, pastille du mode d'exécution quand la place le permet (AMRAP, Tabata) : Figma, spec §2, prompt.
- 22/12/2026 : carte compacte, photos centrées sur le rail et rail traversant la carte : Figma, spec §2, prompt.
- 22/12/2026 : carte compacte, trait horizontal reliant les mini photos : Figma, spec §2, prompt.
- 22/12/2026 : transition compacte/dépliée en un seul mouvement continu (remplace les deux tiroirs) : spec §2 et prompt.
- 22/12/2026 : ordre des zones de la carte (tiroir global au-dessus de la seconde partie compacte) : spec §2.
- 22/12/2026 : Death by, carte Mouvements exécutés avec « À la suite » : bande des autres modes, carte choisie, récupération sur la même ligne (Figma + spec §3).
- 22/12/2026 : carte Mouvements exécutés en bande étendue à Tabata, For time (À la suite), Renforcement, Progression, À l'échec ; cadres Intervalle (Death by) et Durée (AMRAP) pleine largeur sur une ligne : Figma + spec §3.
- 22/12/2026 : Exercice libre, ligne « Pause entre les côtés » ajoutée aux deux tiroirs (omission corrigée) : Figma + spec §4.
- 22/12/2026 : Tabata, mouvement déployé, ligne « Résultat mesuré » remontée en première ligne (Figma + spec §4).
- 22/12/2026 : Tabata, mouvement déployé : Intervalle · Pause à la place de Par côté, Par côté à droite de Pause entre les côtés (Figma + spec §4).
- 22/12/2026 : Tabata, mouvement déployé : carte « Exécution des deux côtés ? » (Non | Oui ; si Oui : Par côté | Alterné) en bande avec Pause entre les côtés quand Par côté est sélectionné (Figma + spec §4).
- 22/12/2026 : carte « Exécution des deux côtés ? » (hauteur d'un cadre, 76) étendue à Tabata, Death by, Progression, À l'échec, Renforcement, Superset (×2), For time et Exercice libre (×2) ; anciens cadres Par côté et Pause entre les côtés retirés ; Cadence en bas à droite ; spec §4 réécrite (Figma + spec).
- 22/12/2026 : carte « Exécution des deux côtés ? » : cadre de l'option sélectionnée à 76 de haut (hauteur d'un cadre Charge), carte de 114 ; reprise sur les 10 écrans (Figma + spec §4).
- 22/12/2026 : For time, carte « Exécution des deux côtés ? » : sans pause (Alterné), les deux options occupent toute la largeur de la bande (Figma + spec §4).
- 22/12/2026 : Cadence en ligne fine pleine largeur (38) en bas du tiroir, sur tous les formats ; Charge reste seul à gauche sur Death by, Progression et À l'échec (Figma + spec §4).
- 22/12/2026 : « Bip de cadence » et Pause sans contrôle segmenté (trait ou valeur sur le stepper, raccourcis au clavier) ; pastilles de la Pause retirées du cadre (Figma + spec §4).
- 22/12/2026 : Charge sans segmenté Sans | Avec (stepper seul, Égaliser en état de la valeur), aligné sur Pause et Pause entre les séries ; 10 écrans (Figma + spec §4).
- 22/12/2026 : Exercice libre : lien « Personnaliser chaque série » sous Charge ; séries variables sans cadres Charge et Pause (Figma + spec §4).
- 22/12/2026 : Exercice libre (×2) : Mode et Autre résultat mesuré sous un même cadre blanc, filet retiré (Figma + spec §4).
- 22/12/2026 : liseré fin ton sur ton (1 px) sur tous les cadres blancs des 10 écrans de tiroir (Figma + spec §4).
- 22/12/2026 : marges de 14 à gauche et à droite autour des contrôles de « Mouvements exécutés » (8 écrans) et de « Exécution des deux côtés ? » (10 écrans) (Figma + spec §4).
- 22/12/2026 : espacement de 14 entre les trois options de « Mouvements exécutés » (6 écrans, Figma + spec §4).
- 22/12/2026 : carte « Exécution des deux côtés ? » rétablie à ses marges d'origine (10) ; les marges de 14 ne concernent que « Mouvements exécutés ».
- 22/12/2026 : « Mouvements exécutés » rétablie à sa géométrie d'origine (8 écrans) ; règle de marges de 14 retirée de la spec §4.
- 22/12/2026 : marges de 6 de chaque côté du contrôle Mode (Distance | Répétitions | Durée) dans le cadre Mode et Résultat mesuré, Exercice libre (2 écrans, Figma + spec §4).
- 22/12/2026 : cadre « Pause entre les côtés » élargi et aligné à gauche sur le cadre de droite de la ligne au-dessus (9 écrans, Figma + spec §4).
- 22/12/2026 : ligne « Phases du mouvement » placée dans un cadre blanc pleine largeur, Exercice libre (2 écrans, Figma + spec §4).
