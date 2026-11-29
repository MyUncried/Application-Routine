# Rapport de mission — documentation de la planification (grille de créneaux)

- **Identifiant** : PLANIF-GRILLE-DOC-2026-11-18 ; objectif : mettre à jour la documentation (classe B) d'après les décisions de Hermann du 18/11/2026 et préparer le prompt Claude Code d'application.
- **Branche / départ** : `docs/planification-grille-creneaux`, créée depuis `main` au commit `6a7e0376`.
- **Périmètre demandé** : mise à jour de la documentation et rédaction du prompt. Aucun code applicatif.
- **Périmètre traité** : registre (D-519 à D-523 + À CLARIFIER), chapitre 10 (RM-253 à RM-259, annotations RM-054a et sections x fois sur n / répétition du créneau), chapitre 13 (CE-UI-12, annotations CE-UI-05 et CE-UI-11), chapitre 06 (écrans retirés, stepper remplacé), chapitre 04 (ordre des contenus), matrice de planification, prompt.
- **Constats** : quatre points arbitrés par Hermann le 18/11/2026 : Rappel « Sans » (D-524), occurrences passées rejouables (D-525, remplace RM-049), unité « mois » retirée (D-526), roulette du Rappel sans unité.
- **Preuves et tests** : aucun test applicable (documentation). Recherche ciblée des anciennes formulations (stepper, interrupteur, x fois sur n, frames retirées) ; textes d'origine conservés avec annotation datée.
- **Hypothèses non démontrées** : ch08, ch09, PRODUCT.md et les DSF n'ont pas été modifiés ; leur dépendance au stepper et à l'interrupteur n'a pas été vérifiée exhaustivement (ch09 : mention du Rappel annotée ; texte de l'Occurrence planifiée non relu au regard de D-525).
- **Éléments non corrigés / hors périmètre** : aucun point À CLARIFIER restant ; écrans Figma non modifiés (option « 5 min » du Rappel, « mois » dans la Répétition, Agenda) ; captures du chapitre 06 et de la matrice non régénérées ; DSF du sélecteur numéroté non édité.
- **À vérifier sur appareil réel** : sans objet pour cette mission ; à vérifier lors de l'implémentation (roulettes natives, popovers, grille 7 colonnes, modale iOS).
- **Fichiers modifiés** : chapitres 04, 06, 07, 10, 13 de `docs/Specifications-fonctionnelles/` ; `docs/MATRICE-PLANIFICATION-2026-10-08.md` ; nouveaux : `docs/PROMPT-CLAUDE-CODE-PLANIFICATION-GRILLE-2026-11-18.md` et ce rapport.
- **Classe de synchronisation** : B (évolution validée explicitement). Documents mis à jour : ceux listés ci-dessus.
- **Commit final et état Git** : voir le message de livraison (hash et état renseignés après commit).

- **Renumérotation (18/11/2026)** : D-516 à D-518 étant pris par les PR #427 et #431, les décisions de la planification sont D-519 à D-527 ; RM-253 à RM-264 et CE-UI-12 inchangés. D-527 et RM-260 à RM-264 (cycle, nom, migration) sont une proposition de Claude à valider par Hermann.
- **Ajout EMOM en durée (18/11/2026)** : D-528, RM-265 à RM-268, CE-UI-13 (ch07, ch10, ch13) et `docs/PROMPT-CLAUDE-CODE-EMOM-DUREE-2026-11-18.md`. Compléments d'exécution (effort partiel, sons, Repos sans effet) proposés par Claude, à valider.
- **Ajout coins du chronomètre (18/11/2026)** : D-529, CE-UI-14 et `docs/PROMPT-CLAUDE-CODE-COINS-CHRONOMETRE-2026-11-18.md`. Format « +Tour · n » proposé par Claude, à valider.
- **Ajout annonce des tours (18/11/2026)** : D-530, RM-269, CE-UI-14 (ligne ajoutée) et `docs/PROMPT-CLAUDE-CODE-ANNONCE-TOURS-2026-11-18.md`.
- **Ajout Max (19/11/2026)** : D-531, RM-270 à RM-272, annotations ch13 et `docs/PROMPT-CLAUDE-CODE-MAX-2026-11-19.md`.

## Complément du 19/11/2026

- Figma : écran « Répétition en jours (proposition) » `12665:27227` placé à droite de « P-Planifier une séance — Création », rangée décalée de 482 ; écran « cycle étendu à 3 » `12624:29713` supprimé (D-523, CE-UI-12, matrice et prompt annotés, texte d'origine conservé).
- Figma : 14 écrans calendrier au format onglets du catalogue (onglet actif `11704:29295` cloné, libellés Journal / Agenda / Vue d’ensemble).
- Décision D-532 (classe B) ; ch06 et ch13 annotés.
- Non vérifié : rendu visuel (captures non lisibles depuis l’environnement) ; contrôle géométrique seul. À vérifier par Hermann sur le Figma.
- Écran « Agenda — Planning (proposition) » inchangé ; collision de mot « Agenda » à arbitrer.

- Figma : contenu du modal « Sélecteur numéroté » reporté dans « Modal — Planifier une séance — Sélectionner une séance » `7599:14197` (arrière-plan conservé) ; écran `12628:34456` supprimé.

## Complément du 19/11/2026 (suite) — Agenda

- Figma : écran « Agenda — Planning (proposition) » repris (onglets, zone de contexte en trois lignes, cartes de jours, carte de routine) ; bande et dégradé des 15 écrans calendrier alignés sur la zone de contexte de « Planifier une séance ».
- Docs : `docs/DSF-AGENDA-PLANNING-2026-11-19.md` créé ; D-533 (registre, ch07) ; CE-UI-15 (ch13). Classe B pour le rendu, classe C (À CLARIFIER) pour la spécialité, la condition d’« Aujourd’hui » et la logique des teintes.
- Non vérifié : rendu visuel des écrans (captures non lisibles depuis l’environnement).

- D-533 précisé : la carte de routine remplace la carte de la vue Semaine (Agenda) ; ch06 et ch13 (CE-UI-03) annotés ; états déployé et actions glissées À CLARIFIER.

## Complément du 19/11/2026 (propagation de l’Agenda)

- Figma : zone de contexte, rangée des jours, liste groupée et carte de l’Agenda reportées sur 8 écrans : Semaine `1992:5101`, Actions glissées `1992:5962`, Séance déployée `1992:6389`, Après suppression `2074:86`, Étirements — Actions glissées `2094:86`, Mardi sélectionné `2252:86`, et fonds des modales `1992:5365`, `1992:6102`. Bande (115, y = 92) inchangée.
- Séance déployée : carte de l’Agenda + filet et liste des exercices clonés de `6227:5381` (catalogue).
- Docs : DSF Agenda § 6 ; CE-UI-15 annoté. Classe B (rendu).
- Non fait : écrans Jour (`1992:5510`, `1992:5602`, `1992:5697`, `1992:5794`, `2059:267`, `2128:86`) et Mois (`1992:5237`) : question de périmètre posée à Hermann.
- Non vérifié : rendu visuel (captures non lisibles depuis l’environnement) ; contrôle géométrique seul. Les jeux de dates des anciens écrans (3–9 août) sont remplacés par ceux de l’Agenda (16–22 novembre).
- Commit : voir le message de livraison.

## Complément du 19/11/2026 (routine à plusieurs séances)

- Diagnostic (branche locale `planification/ce-ui-12-20261118`, commit `a22f9f71`, non poussée) : la Routine est bien enregistrée une fois, avec son nom (RM-258, RM-261), et `occurrences.ts` produit une occurrence à plusieurs contenus ; `CalendarWeekScreen.tsx` (`itemsByDay`) crée une carte par contenu, chacune avec son « Démarrer » (`/execution` avec un seul `sessionId`). Code non modifié ; correction à faire dans cette branche : une carte par occurrence, puis orchestration au-dessus de `ExecutionService`.
- Décision D-534 (ch07), DSF Agenda § 7, ch13 annoté. Classe B.
- Figma : écran « Exécution d’une séance — Initial — Enchaînement (proposition) » ; chevron, alignements, bande et trait droit sur la carte de routine (Agenda et 8 écrans calendrier).
- Non fait : code de planification et d’exécution ; écran Jour (à remplacer) et Mois non modifiés ; dessin de l’arrêt d’une séance enchaînée.
- Non vérifié : rendu visuel (captures non lisibles) ; tests non applicables (documentation et Figma).

- Docs (19/11/2026, suite) : `docs/DSF-BARRE-TITRE-ONGLETS-2026-11-19.md` créé (DSF-SEGMENTES-TITRES et DSF Agenda renvoient vers lui) ; `docs/PROMPT-CLAUDE-CODE-AGENDA-ONGLETS-2026-11-19.md` rédigé (onglets, Agenda, une carte par occurrence). Enchaînement des séances : prompt distinct, non rédigé.
- Docs : `docs/PROMPT-CLAUDE-CODE-ENCHAINEMENT-SEANCES-2026-11-19.md` rédigé (orchestration au-dessus du moteur, voile de transition ; arrêt volontaire À CLARIFIER).
- Figma : écran « Calendrier — Semaine — Étirements — Actions glissées » (`2094:86`) supprimé, redondant avec « P-Calendrier — Semaine — Actions glissées » (`1992:5962`) ; ch06, ch13 et DSF Navigation annotés. Les matrices datées (07/10 et antérieures) conservent la référence, comme instantanés historiques.
- Figma : écran « Calendrier — Semaine — Après suppression d’une planification » (`2074:86`) supprimé ; les 4 liens de prototype de la modale « Supprimer des occurrences » qui y menaient sont retirés (les boucles de prototype ne sont plus maintenues). ch06, ch13 et DSF Navigation annotés.
- Figma : écran « Calendrier — Semaine — Mardi sélectionné » (`2252:86`) supprimé (comportement déjà spécifié) ; ch06, ch13 et DSF Navigation annotés.
- Figma : écran « Calendrier — Jour suivant — Glissement gauche — MVP » (`2059:267`) supprimé (la vue Jour est remplacée par le Journal, à spécifier) ; ch06, ch13 et DSF Navigation annotés.
- Figma : écran « P-Calendrier — Mois » (`1992:5237`) supprimé ; la Vue d’ensemble n’a plus d’écran de référence (contenu à spécifier) ; ch06, ch13 et DSF Navigation annotés.

## Complément du 19/11/2026 (Journal)

- Figma : écran « Calendrier — Journal — MVP » finalisé (cartes teinte `#EAEAFF`, bouton « Modifier la planification » = composant `DSF / Actions / Édition — carré`, lignes 2 et 3 inversées) ; 4 écrans Jour supprimés (`1992:5602`, `1992:5697`, `1992:5794`, `2128:86`) ; 3 liens de navigation Calendrier redirigés vers « P-Calendrier — Semaine » ; trous de mise en page refermés sur la page.
- Docs : `docs/DSF-JOURNAL-2026-11-19.md` créé ; D-535 (ch07) ; ch06, ch13 et DSF Navigation annotés ; DSF Agenda (§ 6 actions glissées 86 × 54, renvoi au Journal). Classe B ; définition « Actives / Terminées » retenue par Claude (À CLARIFIER : écran de filtre ; déployé du Journal = celui de l’Agenda et du catalogue, décidé par Hermann).
- Non vérifié : rendu visuel (contrôle géométrique seul) ; tests non applicables.

- Journal (suite, 19/11/2026) : ligne 2 = symbole des zones corporelles sans cercle ; ligne 3 = « X à venir, jusqu’au jj/mm/aaaa » ; déployé = phrase de récurrence puis séances (DSF Journal, D-535, prompt mis à jour). Code couleur Journal/Agenda : proposé, non arbitré.

## Complément du 20/11/2026 (modification des occurrences)

- Décision D-536 (ch07) : figement des occurrences commencées, application des modifications de routine aux occurrences non commencées, protection par groupe (date et heure ; séances ; rappel), modification d'une occurrence seule dans l'Agenda, bouton « Rattraper ». DSF Journal § 5, DSF Agenda § 8, `docs/PROMPT-CLAUDE-CODE-MODIFICATION-OCCURRENCES-2026-11-20.md`. Classe B.
- Précisé le 20/11/2026 : une séance ajoutée à la main se retire, les séances de la routine se désactivent ; créneaux non concernés grisés (règle de rendu, sans écran).
- Non fait : modale de choix et état rouge « Rattraper » (Figma) ; stockage de la date réelle d'exécution à confirmer dans le code.
- Non vérifié : tests non applicables (documentation).

## Complément du 20/11/2026 (suppression, photos du catalogue)

- Décision D-537 (ch07) ; ch03 et ch13 annotés (dialogue à trois choix remplacé) ; DSF Journal § 6, DSF Agenda § 8. Classe B ; titre des dialogues du Journal retenu par Claude.
- Figma : dialogues « Supprimer des occurrences » et « Supprimer une planification unique » passés au format titre seul (doublon à supprimer, à arbitrer) ; deux écrans créés pour le Journal ; variantes « Titre seul » et « Titre et message » ajoutées à `DSF / Overlays / Confirmation` ; bouton « Rattraper » sur les cartes rouges ; 38 photos de la carte de séance du catalogue ramenées à l’aplat du composant.
- Non fait : fenêtres de choix « Cette occurrence seulement / Toute la routine » et de confirmation de modification globale (textes non fournis).
- Non vérifié : rendu visuel (contrôle géométrique seul) ; tests non applicables.
- Figma (20/11/2026, suite) : doublon « P-Modal — Supprimer une planification unique — Calendrier » supprimé ; bouton crayon « Modifier la planification » retiré des cartes du Journal ; DSF Journal, D-535, D-537 et prompts mis à jour (l'ouverture de la routine passe par le cadre de gauche, à confirmer dans le code).
- Précisé le 20/11/2026 : dans l'Agenda, toute modification ne concerne que l'occurrence (aucun choix « Cette occurrence / Toute la routine ») ; D-536, DSF Agenda § 8 et les deux prompts corrigés (texte d'origine conservé et annoté). Fenêtre de choix non dessinée, sans objet.
- Vocabulaire (20/11/2026) : dans l'interface, « créneau » désigne l'occurrence ; messages : « N créneaux non commencés seront modifiés. », « La routine et ses N créneaux seront supprimés. », « N créneaux non commencés seront modifiés ; La routine sera archivée. » (D-536, D-537, DSF Journal, prompts, deux écrans Figma du Journal).

## Complément du 20/11/2026 (Agenda — zone de contexte)

- Décision D-538 (ch07) ; DSF Agenda § 2 réécrit (§ 3 renvoie au § 2) ; D-533 et ch13 annotés ; texte d'origine conservé entre crochets. Classe B (rendu) ; prompt `docs/PROMPT-CLAUDE-CODE-AGENDA-ZONE-CONTEXTE-2026-11-20.md`.
- Figma : écran « P-Calendrier — Semaine — Carrousel dans la zone de contexte (proposition) » (`12765:24572`) validé par Hermann (deux lignes : « Aujourd'hui » + mois centré entre doubles flèches ; flèches de semaine, sept cartes 36 × 46, « Planifier » 34 × 34). Composant `icon/aujourd'hui` (jeu à deux variantes : Jour courant gris, Autre jour bleu) créé ; « + » de `icon/planifier` recentré dans le composant.
- Non fait : les écrans Semaine d'origine (dont `1992:5101`) et l'écran Journal n'ont pas été redessinés ; « Planifier » 32 → 34 reste à aligner sur ces écrans.
- À CLARIFIER : libellé du mois sur une semaine à cheval sur deux mois ; balayage.
- Non vérifié : rendu visuel côté Claude (contrôle géométrique, puis capture de Hermann sur la version intermédiaire) ; tests non applicables.

## Complément du 20/11/2026 (Agenda — filtre par routine)

- Décision D-539 (ch07) ; DSF Agenda § 9 et § 2 (icône sur la ligne 1) ; ch13 annoté ; prompt `docs/PROMPT-CLAUDE-CODE-AGENDA-FILTRE-ROUTINE-2026-11-20.md`. Classe B (rendu) ; classe C pour le contenu de la liste (routines archivées comprises, ordre alphabétique) et la définition du compteur, retenus par Claude.
- Figma : composant `icon/filtre-routine` (Inactif / Actif) et `icon/aujourd’hui`, rangés dans le cadre « Icônes — Agenda » à gauche de l'écran carrousel ; icône entonnoir ajoutée à l'écran carrousel ; deux écrans créés (« … — Choix de la routine (proposition) », « … — Vue filtrée (proposition) », sous les autres écrans du prototype). Quatre tranches d'export (« Slice 1 ») supprimées des écrans Semaine.
- Correction : le composant `icon/aujourd’hui` n'était rattaché à aucune page lors de sa création ; il est maintenant dans le cadre « Icônes — Agenda ».
- Non fait : écrans Semaine d'origine et Journal non redessinés ; ordre de la liste et compteur à confirmer par Hermann.
- Non vérifié : rendu visuel (contrôle géométrique seul) ; tests non applicables.
- Précisé le 20/11/2026 : la fenêtre de choix devient une modale simplifiée du Journal (cartes réduites au nom et à « X à venir, jusqu'au… », sélecteur à cocher, sélection multiple, barre de séparation et bouton « Filtrer N routines ») ; pastille « N routines ✕ » ; D-539, DSF Agenda § 9 et prompt mis à jour. Écrans Figma « Choix de la routine » et « Vue filtrée » redessinés.
- Précisé le 20/11/2026 : la vue filtrée garde la zone de contexte inchangée (pas de pastille ni de compteur) ; l'icône entonnoir devient pleine et bleue quand le filtre est actif ; la liste ne montre que les créneaux des routines choisies pour la semaine affichée. Bouton « Afficher toutes les routines » sans sélection et durée du filtre retenus par Claude. D-539, DSF Agenda § 9 et prompt mis à jour (texte précédent sur la pastille et le compteur remplacé). Écran Figma « Vue filtrée » refait.
- Précisé le 20/11/2026 : la modale « Filtrer par routine » affiche la zone de contexte du Journal sans « Planifier » (compteurs, recherche, filtre, tri) ; DSF Agenda § 9, D-539 et prompt mis à jour ; écran Figma « Choix de la routine » complété.
- Précisé le 20/11/2026 : modale du filtre sans compteurs ni trait de séparation en bas ; fond de la zone de contexte du Journal depuis le haut de la modale, en-tête posé dessus. DSF Agenda § 9, D-539 et prompt corrigés ; écran Figma « Choix de la routine » mis à jour.
- Précisé le 20/11/2026 : dans la modale du filtre, boutons de filtre et de tri alignés à droite, champ de recherche élargi.
- Précisé le 20/11/2026 : modale du filtre sans halo blanc ni fond blanc de l’en-tête ; bouton « Filtrer N routines » à la position standard des boutons primaires (y = 802, 354 de large). Aucune règle modifiée.
- Figma (20/11/2026) : écrans « Choix de la routine » et « Vue filtrée » replacés à droite de l'écran carrousel (les deux modales du Journal décalées d'autant) ; écrans « P-Suivi — Séances — Liste condensée » (`1992:8843`) et « Suivi — Séances — Vue déployée » (`1992:8996`) supprimés de la page Prototype MVP (historique présenté dans l'Agenda). Les copies de ces écrans des pages « Suivi » et « Conception — Hors MVP » sont conservées. Annotés : ch06, ch13, DSF Navigation ; les matrices et rapports datés (septembre-octobre 2026) restent inchangés (instantanés). Classe B.
- Non vérifié : rendu visuel ; tests non applicables.
- Livraison du 20/11/2026 : deux prompts à appliquer dans l'ordre (zone de contexte D-538, puis filtre par routine D-539) ; le premier réserve l'emplacement de l'icône du second. Documentation relue : DSF Agenda § 2 et § 9, ch07 (D-538, D-539), ch13 à jour.

## Complément 20/11/2026 — déploiement de la zone de contexte (D-538) et décisions de Hermann
- Décisions (classe B) : libellé du mois = mois comptant le plus de jours de la semaine affichée (règle ISO 8601 du jeudi appliquée au mois) ; balayage de la rangée des jours = changement de semaine, à valider à l'usage ; déploiement sur tous les écrans.
- Figma : zone de contexte (Aujourd'hui, mois, flèches, sept jours, filtre, Planifier 34×34) copiée sur les quatre écrans Semaine (déployé, actions glissées, séance déployée, modale de suppression) ; liste remontée à y=111 ; Planifier 34×34 à (352,149) sur le Journal et ses deux modales de suppression. Aucune interaction de prototype perdue (aucune réaction dans les éléments remplacés). Vérification géométrique uniquement (positions identiques à l'écran de référence) ; aucun rendu vu.
- Documents : DSF Agenda (À clarifier remplacé, original conservé entre crochets), D-538 du registre, prompt zone de contexte.
- Non traité, à arbitrer : fonds périmés des deux anciennes modales (Jour) — non modifiées.
- Tests : non applicables (documentation et maquettes).

## Complément 20/11/2026 (suite) — jetons de texte des cartes du calendrier et de la planification
- Décision de Hermann (classe B, rendu) : nom de la routine et lignes dessous prennent les tailles des cartes des catalogues (nom Inter Semi Bold 15, lignes Inter Regular 12), avec un jeton chacun : `KODJO / DSF / Card name` (créé) et `KODJO / DSF / Card metadata` (existant).
- Figma : appliqués aux 68 cartes « Ligne d’agenda » et « Ligne — Routine » de la page Prototype MVP (68 noms, 272 lignes), modales de suppression et de sélection comprises ; plus aucun texte 16 Semi Bold ni 13 Regular dans ces cartes. Positions inchangées ; vérification géométrique uniquement, aucun rendu vu.
- Icônes Agenda déplacées dans la planche DSF « Icônes — navigation et catégorie » ; fiche « Planifier et aujourd’hui » alignée sur les boutons 34×34.
- Non traité : les noms des cartes de catalogue utilisent encore le style générique « Texte / Inter Semi Bold 15 » et non le nouveau jeton (aucun écart visuel).
- Tests : non applicables.

## Complément 20/11/2026 (suite 2) — comportement du filtre par routine (D-539, classe B)
- Décision de Hermann : toucher l'icône bleue désactive le filtre sans ouvrir la modale ; la modale s'ouvre toujours vide ; bouton désactivé tant qu'aucune routine n'est cochée ; « Afficher toutes les routines » supprimé.
- Documents : DSF Agenda § 9, D-539 (registre), prompt du filtre (formulations remplacées conservées entre crochets). Figma : aucun changement (la modale montre déjà l'état avec sélection ; l'état désactivé est celui du bouton primaire du DSF).
- Tests : non applicables.

## Complément 20/11/2026 (suite 3) [rendu de l’expiré remplacé : cadre rouge conservé et étiquette rouge « Expirée » à la place du bouton, décision de Hermann] — cycle de vie d'une routine (D-540, classe B)
- Décisions de Hermann : créneau manqué rattrapable jusqu'au créneau suivant, sinon 10 jours ; ensuite « expiré » ; routine active/terminée calculée ; plus d'archivage de routine ; filtre « Terminées » ; durée sans réglage de profil. Retenus par Claude (classe C) : état expiré non modifié par la routine et supprimé avec elle, libellé du message de suppression.
- Documents : registre (D-540, D-537 et D-539 annotés), DSF Journal § 2 et § 6, DSF Agenda § 10, prompt `PROMPT-CLAUDE-CODE-CYCLE-VIE-ROUTINE-2026-11-20.md`.
- Figma : message de la modale de suppression avec historique remplacé (écran renommé « Supprimer une routine avec historique ») ; écran « P-Calendrier — Semaine — Créneau expiré (proposition) » créé (cadre gris clair, nom en gris secondaire, sans bouton). Aucune action glissée « Archiver » n'existe sur les écrans Journal. Vérification géométrique uniquement.
- Non traité : prompt de suppression d'origine non réécrit (remplacé par le nouveau prompt).
- Tests : non applicables.

## Complément 20/11/2026 (suite 5) — Calendrier à deux onglets (D-542, classe B) : le troisième onglet est retiré de 13 écrans ; Journal et Agenda centrés ; vue Plan conservée comme analyse (3 écrans, 3 onglets) ; DSF Plan et prompt Plan marqués suspendus ; D-541 annoté. Vérification géométrique uniquement, tests non applicables.

## Complément 20/11/2026 (suite 4) — troisième onglet « Plan » (D-541, classe B)
- Décision de Hermann : le troisième onglet s'appelle « Plan » et présente une grille d'une semaine (routines en lignes, jours en colonnes) dans le centre de l'écran ; pas de vue mois ni quinze jours. Retenus par Claude (classe C) : routines affichées, filtre commun avec l'Agenda, toucher une case.
- Figma : onglet renommé sur les 15 écrans du calendrier ; écrans « Grille du mois (proposition) » (à supprimer, non validé) et « Routines et jours (proposition) » dessinés. Vérification géométrique uniquement.
- Documents : D-541, D-532 annoté, DSF Barre de titre, nouveau DSF Plan, prompt `PROMPT-CLAUDE-CODE-PLAN-2026-11-20.md`.
- À clarifier : plusieurs créneaux d'une même routine le même jour.
- Tests : non applicables.

## Complément — Catalogue officiel (CPT-23), 20/11/2026

- **Classe B** (décision explicite de Hermann : « le compte Kodjo »). Le catalogue de base des Mouvements est publié sur un compte KODJO comme Bibliothèque publique (CPT-22), téléchargé après la première connexion, non livré dans le paquet de l'application. Les 60 fiches actuelles sont un jeu de test.
- **Source normative absente de cette branche** : le chapitre 07 de la section « Gestion de compte » n'existe que sur la PR #446 (`claude/blissful-meitner-iauzaf`). Pas de fusion. Patch préparé : `_bmad-output/compte/integration-documentaire-CPT-23.patch` (ajoute la ligne CPT-23 après CPT-22).
- **Vérification** : `git apply --cached --check` sur un index temporaire de la branche de la PR #446 : applicable.
- **Statut : préparé, non appliqué.** À appliquer sur la branche de la PR #446. [Appliqué le 25/11/2026 sur cette branche sous le numéro **CPT-33** : CPT-23 y désignait déjà les notifications push (décision du 24/11/2026). Mention dans le plan du lot Compte ajoutée.] Le plan du lot Compte (`_bmad-output/compte/plan-lot-compte.md`, même PR) doit aussi mentionner l'envoi du catalogue officiel comme suite de T6.
- Aucun test applicable (documentation).

## Complément 23/11/2026 — Programmes : période, routines, rattachement (D-560 à D-562, classe B)
- Décisions explicites de Hermann (conversation du 23/11/2026). Figma : « PROG — 13 Créer ou configurer un programme » (période : ligne « N jours, soit S semaines » ; routines au format Journal ; halo sous Annuler), « P-Planifier une séance — Choix du programme (proposition) » (modale « Rattacher un programme », sans Valider, radios), halo rétabli dans « Modal — Planifier une séance — Sélectionner une séance ».
- Documents : `docs/DSF-PROGRAMMES-2026-11-23.md` (nouveau) ; registre ch07 D-560, D-561, D-562 ; D-332 annoté ; ch04 « Ce qui reste à concevoir » annoté. Prompts : `docs/PROMPT-CLAUDE-CODE-PROGRAMME-{PERIODE,ROUTINES,SELECTION}-2026-11-23.md`.
- Mode « pendant » de la période : spécifié, non dessiné dans Figma.
- Le code ne contient pas encore l'objet Programme : les prompts demandent de ne pas l'inventer.
- Tests : non applicables.

## Complément 23/11/2026 (suite) — Nom des routines unique parmi les actives (D-563, classe B)
- Décision explicite de Hermann : unicité du nom parmi les routines actives (suffixe « (2) » proposé à la création, modifiable ; routine terminée garde son nom ; contrôle à la réactivation par extension de période ou ajout de créneaux ; séances inchangées). Remplace le « non unique » de D-553 (branche `docs/agenda-seances-journal-filtre-20261121`) et rétablit RM-258 / RM-261 / D-522 pour les routines actives.
- Appliqué sur cette branche : registre ch07 D-563 ; DSF Journal § 6 bis.
- **Préparé, non appliqué** (source normative sur la branche Agenda, non fusionnée) : `_bmad-output/compte/integration-documentaire-D-563-branche-agenda.patch` — document Agenda (§ 1, § 2), registre (D-522, D-553, note RM), ch04, ch10 (RM-258, RM-261, complément 21/11), ch13 ; `git apply --cached --check` sur un index temporaire de la branche Agenda : applicable (5 fichiers).
- Renumérotation antérieure : décisions Programmes D-560 à D-562 (collision avec D-543 à D-552 de main).
- Tests : non applicables.
- Prompt Claude Code : `docs/PROMPT-CLAUDE-CODE-NOM-ROUTINE-UNIQUE-2026-11-23.md`.

## Complément 24/11/2026 — Carte de séance du catalogue : mosaïque et informations (D-564, D-565, classe B)
- Décisions explicites de Hermann (conversation du 24/11/2026) : mosaïque des images des mouvements (disposition fixée par le nombre d'images, 5 et plus en « 4 + compteur », vue retenue = la plus à droite, ou la plus large s'il y en a trois ; rectangle stocké par image, détecté à la publication puis vérifié ; vue utilisée entière, sinon bords réduits autour du centre) ; informations de la carte repliée = nom, mouvements, formats, durée.
- Figma : planche « Visuel de séance — essais de mosaïque (1 à 6 images) » et écran d'essai « P-Catalogue des séances — Visuel en mosaïque et informations (essai) » (cartes détachées, composant `DSF / Cards / Séance` non modifié).
- Documents : `docs/DSF-CARTE-SEANCE-VISUEL-INFOS-2026-11-24.md` (nouveau) ; registre ch07 D-564, D-565 ; note de révision en tête de `docs/KODJO-Spec-Carte-et-catalogue-seances-2026-10-27.md`. Prompt : `docs/PROMPT-CLAUDE-CODE-CARTE-SEANCE-MOSAIQUE-2026-11-24.md`.
- Non traité : composition (points 3 à 6 de la liste de Hermann), composant Figma à mettre à jour, carte déployée inchangée.
- Constat : sur les 60 illustrations du 17/11/2026 (branche `assets/illustrations-60-20261117`, 1206 × 987), environ 54 sont composées de plusieurs vues et 6 sont simples ; détection stricte des séparations sur 44, assouplie sur 8 autres avec fausses séparations possibles. Hypothèse non démontrée : la fiabilité d'une détection assouplie.
- Vérification sur iPhone à faire : lisibilité des mosaïques à 64 pt. Essai de rendu des 60 illustrations livré à Hermann le 24/11/2026 (43 à deux vues, 10 à trois, 7 simples ; correction du 24/11 : `FIT-STR-003`, `FIT-PIL-006`, `REED-005`, `REED-007` sont des mises en page « deux en haut, une large en bas ») et jugé « très correct » ; coupes de têtes ou de jambes possibles dans les cases carrées, acceptées. À confirmer sur iPhone avec les vraies cartes.
- Tests : non applicables.

## Complément 24/11/2026 — Icônes et teintes des états de l'Agenda (D-566, classe B)
- Décision explicite de Hermann (conversation du 24/11/2026) : icône ronde 28 pt par état (option 2), cadre bleu pour Démarrer, rouge pour en retard et arrêtée, vert complétée, orange partielle, gris supprimée ; Rattraper porte le même triangle bleu que Démarrer.
- Figma : écran d'essai « P-Calendrier — Semaine — Icônes d'état (essai) » et légende des deux options ; composants et écrans de production non modifiés (légende alignée : triangle bleu pour Rattraper).
- Documents : `docs/DSF-AGENDA-PLANNING-2026-11-19.md` (teinte du cadre, pastille d'action, annotées) ; registre ch07 D-566.
- Non traité : propagation à l'écran Agenda de production, aux chapitres 09/10 et aux prompts Agenda ; anneau « Partielle » : décidé fixe (pas de progression réelle) ; légende Figma passée en triangle bleu pour Rattraper. Relief au repos et état appuyé réservés à Démarrer et Rattraper (colonne « Appuyé » ajoutée à la légende) ; icônes d'état à plat.
- Vérification sur iPhone à faire : lisibilité des icônes de 28 pt et contraste des cadres.
- Tests : non applicables.
- Figma (24/11/2026, suite) : icônes et teintes d'état propagées à 15 écrans Agenda (57 lignes ; « Expirée » inchangée) ; carte d'essai du catalogue : bouton Démarrer en icône à relief, durée déplacée en ligne 3 (suivie des formats). Composant `DSF / Cards / Séance — catalogue` non modifié ; carte déployée non traitée. Documents : `docs/DSF-CARTE-SEANCE-VISUEL-INFOS-2026-11-24.md` § 2. Tests : non applicables.
- Prompt Claude Code : `docs/PROMPT-CLAUDE-CODE-AGENDA-ICONES-ETAT-2026-11-24.md` ; prompt de la carte de séance mis à jour (durée en ligne 3, bouton Démarrer en icône) ; DSF Agenda : « Rattrapable » et « Expiré » précisés. Prompts Agenda du 20/11 inchangés (règles d'état toujours valables, présentation remplacée par D-566).
- Ajout de l'état Expirée (icône horloge, disque gris, à plat) : légende et écran d'essai Figma, écran « Créneau expiré (proposition) », D-566, DSF Agenda, prompt Agenda. Remplace la mention « Expirée inchangée » des compléments précédents. Tests : non applicables.

## Complément 25/11/2026 — Composant de carte de séance du catalogue et modales de sélection (D-567, classe B)
- Décision explicite de Hermann (24–25/11/2026) : carte repliée à trois lignes sans chevron, toucher la carte = composition en modale, variante de sélection sans Démarrer pour les modales de sélection ; Conception — Hors MVP non touché (remplacement global ultérieur).
- Figma : 30 cartes `DSF / Cards / Séance` (Catalogue, Replié) remplacées par `DSF / Cards / Séance — catalogue` dans 9 écrans catalogue du prototype et dans la modale « Planifier une séance — Sélectionner une séance » (variante `État=Sélection`, sans Démarrer) ; réactions de prototype recopiées ; contenus fictifs repris des cartes d'essai.
- Documents : `docs/DSF-CARTE-SEANCE-VISUEL-INFOS-2026-11-24.md` (§§ 2, 2 bis, 4) ; registre ch07 D-567 (D-565 précisé) ; ch13 (CE-T03-01 : cibles de toucher et tests) et ch10 (chevron) annotés ; `docs/DSF-CARTES-ICONES-APPUIS-2026-09-30.md` et `docs/KODJO-Catalogues-cartes-modales-2026-11-06.md` précisés ; note de révision de la spec carte/catalogue ; prompt `docs/PROMPT-CLAUDE-CODE-CARTE-SEANCE-MOSAIQUE-2026-11-24.md`.
- Non traité : cartes Archivé et Déployé de l'ancien composant et contextes Calendrier, Suivi, Choix calendrier/planification et Choix multiple ; modales de composition (création et modification), non validées : leur description est hors de ce lot ; règle de brouillon CE-T03-08 (« Continuer » obsolète à la création) à corriger avec ce lot.
- Dépendance ajoutée (consigne de Hermann, 25/11/2026) : le marquage des photos (rectangle de la vue retenue par image) est un prérequis de la mosaïque ; DSF carte et prompt mis à jour.
- Vérification sur iPhone à faire : lisibilité des trois lignes et des mosaïques à 64 pt, relief de Démarrer, ouverture de la modale, modale de sélection.
- Tests : non applicables.

## Complément 25/11/2026 (suite) — Tabata : séquence d'ouverture et modale allégée (D-568, classe B)
- Décision explicite de Hermann (25/11/2026, captures iPhone) : à l'ouverture du format Tabata, l'écran de choix des mouvements apparaît en premier (changement de séquence, aucun nouvel écran) ; la modale « Paramètres d'exécution » d'un exercice du Tabata ne garde que Charge et De chaque côté ; son intégration sera revue ultérieurement.
- Figma : « Tabata — Modale exercice, standard » et « en alternance » : modale allégée à deux lignes, hauteur de feuille adaptée. Écrans « Conception — Hors MVP » non touchés.
- Documents : registre ch07 D-568 ; `docs/KODJO-Formats-entrainement-2026-11-02.md` § 9.6 ; prompt `docs/PROMPT-CLAUDE-CODE-FORMATS-SEQUENCE-PARAMETRES-2026-11-25.md (renommé et généralisé, voir complément suivant)`.
- Non traité : autres formats (séquence et modale) ; libellé du lien du haut de l'écran de choix des mouvements (« Revenir aux paramètres » ne convient plus à la première ouverture).
- Vérification sur iPhone à faire : ouverture du Tabata sur le choix des mouvements, modale à deux lignes.
- Tests : non applicables.

## Complément 25/11/2026 (suite 2) — Modale d'exercice selon le contexte, tous formats (D-569, classe B)
- Décision explicite de Hermann (25/11/2026) : la modale d'un exercice déjà dans la séance n'affiche que les champs utiles dans son contexte ; un exercice déplacé hors du circuit prend les champs d'un exercice libre ; déploiement aux autres formats ; lien du haut « Paramètres » ; sens inverse (exercice libre entrant dans un format : valeurs conservées, masquées) validé ; liste des champs par format validée (« ok »).
- Figma : 13 écrans allégés (30/30 ; EMOM standard, en alternance, dans chaque intervalle ; AMRAP circuit, buy-in, simple à l'échec, durée à l'échec ; Death by standard et dans chaque intervalle ; For time standard, circuit, buy-in ou buy-out), hauteur de feuille adaptée, contrôle par captures (30/30, EMOM standard, For time circuit). « Conception — Hors MVP » non touché. Libellé « Revenir aux paramètres » : absent de Figma, aucune modification.
- Écart à la liste annoncée : For time conserve la ligne Séries, car son tableau porte les répétitions et pauses (sans elle, la cible de répétitions n'est plus réglable) ; Pause, durée maximum et Récupération retirées.
- Séquence d'ouverture : d'abord comprise comme limitée aux six formats à départ rapide ; [Remplacé le 25/11/2026 : Hermann précise « tous les formats sans exception » — Tabata, 30/30, Renforcement, Progression, À l'échec, Superset, EMOM, AMRAP, Death by, For time].
- Documents : registre ch07 D-569 (D-568 précisé) ; `docs/KODJO-Formats-entrainement-2026-11-02.md` § 9.7 (§ 9.6 annoté) ; prompt `docs/PROMPT-CLAUDE-CODE-FORMATS-SEQUENCE-PARAMETRES-2026-11-25.md`.
- Non traité : modales dédiées de Renforcement, Progression, À l'échec, Superset (inexistantes dans le prototype ; règle documentée) ; modales de composition (création, modification), non validées ; intégration de la modale à revoir ultérieurement.
- Vérification sur iPhone à faire : première ouverture sur le choix des mouvements, lien « Paramètres », champs de chaque modale, sortie et retour d'un exercice hors du format.
- Tests : non applicables.

## Complément 25/11/2026 (suite 3) — Séquence d'ouverture, tous les formats (D-569, classe B)
- Décision explicite de Hermann (25/11/2026) : séquence d'ouverture (choix des mouvements en premier, lien « Paramètres ») applicable à tous les formats sans exception.
- Documents : registre ch07 D-569 ; Formats § 9.7 ; prompt `docs/PROMPT-CLAUDE-CODE-FORMATS-SEQUENCE-PARAMETRES-2026-11-25.md`. Figma : aucun écran concerné (aucun écran ne relie les questionnaires aux catalogues de format à l'ouverture).
- Vérification sur iPhone à faire : première ouverture de chacun des dix formats.
- Tests : non applicables.

## Complément 25/11/2026 (suite 4) — Recouvrement de la modale des formats (D-570, classe B)
- Décision explicite de Hermann (25/11/2026) : à l'ouverture d'un format, sa modale recouvre totalement la modale des formats.
- Figma : aucune modification ; lecture seule, les écrans recouvrent déjà (fenêtre des formats 103–850 pt, modale du questionnaire 95–866 pt). Cause côté application non investiguée (code absent de ce dépôt).
- Documents : registre ch07 D-570 ; Formats § 9.7 ; prompt `docs/PROMPT-CLAUDE-CODE-FORMATS-SEQUENCE-PARAMETRES-2026-11-25.md` (point 4).
- Vérification sur iPhone à faire : recouvrement total à l'ouverture de chacun des dix formats, à la fermeture et au retour.
- Tests : non applicables.

## Complément 25/11/2026 (suite 5) — Récapitulatifs restés à l'ancien ordre (classe A)
- Constat (Hermann, 25/11/2026) : sur « AMRAP — Récapitulatif, suppression glissée » et « …buy-in et incrément », la section Mouvements était en haut, au-dessus des paramètres. Les autres récapitulatifs (ordre : Paramètres d'exécution puis tableau des mouvements, registre du 07/11/2026 et Formats § 9.5) étaient déjà à jour ; ces écrans n'avaient pas été repris. Non causé par les travaux du 25/11.
- Décision de Hermann : option A — reconstruction sur la mise en page de « AMRAP — Récapitulatif », état propre de chaque écran conservé.
- Figma (Prototype MVP, 10 écrans) : AMRAP buy-in et incrément ; AMRAP suppression glissée (glissement porté par la ligne du tableau) ; AMRAP saisie de l'objectif au clavier (répétitions et durée) et saisie d'un incrément négatif ; Progression clavier étapes 1, 2 et 3 et ajout d'une charge ; P-Tabata fiche du mouvement (récapitulatif en alternance sous la fiche). Écrans « (archive) » et page « Profil » non touchés ; « Conception — Hors MVP » non touché.
- Choix de représentation (à valider sur iPhone) : paramètres AMRAP complets (Durée, Nombre d'AMRAP, Repos) sur les écrans qui n'affichaient que la Durée ; section sans buy-in intitulée « Mouvements » (Formats § 7.4) ; Progression : étiquette « (unité, ± kg) » sous le nom, charges « (10 kg) » sous les valeurs, case vide en rouge, case active en bleu clair.
- Documents : aucun (classe A, règle déjà écrite).
- Vérification sur iPhone à faire : glissement de suppression sur une ligne du tableau AMRAP, saisie au clavier AMRAP et Progression.
- Tests : non applicables.

## Complément 25/11/2026 (suite 6) — Appui sur la carte, exercice libre, écran des formats (D-571, classe B)
- Décisions explicites de Hermann (25/11/2026) : l'appui sur la carte d'un Exercice ouvre la page unique du format (plus de distinction questionnaire/récapitulatif) ; déplacer, dupliquer et supprimer restent sur la carte ; exercice libre en modale de type format ; écran des formats : sous-titre retiré, carte Libre de même taille avec logo en cadre pointillé, titre centré.
- Figma (Prototype MVP) : écran des formats `9977:19613` ; modale libre `13242:26255` ; chevauchements corrigés (écran libre, AMRAP plusieurs, composant, mosaïque DSF) ; chevauchements restants volontaires : voile sur « Confirmer la suppression » du catalogue ; pages Démonstrations et Hors MVP intactes.
- Documents : registre ch07 D-571 (annotation de la ligne « Constat c ») ; Formats § 9.8 ; docs 08 et 10 et PRODUCT annotés ; prompt `docs/PROMPT-CLAUDE-CODE-FORMATS-SEQUENCE-PARAMETRES-2026-11-25.md` réécrit.
- Non traité : place de Charge et De chaque côté dans la page du format (aucun écran, signalée À CLARIFIER dans le prompt) ; doc 13 (contrats d'écran) non revue ; modales de composition non validées.
- Vérification sur iPhone à faire : appui sur carte, actions de la carte, modale libre, écran des formats.
- Tests : non applicables.

## Complément 25/11/2026 (suite 7) — Recette iPhone : réglages d'exercice par format (D-572, classe B ; corrections de conformité classe A)
- Décisions explicites de Hermann (25/11/2026) : réglages par format, nombre de cycles, intervalles EMOM, condition d'arrêt AMRAP/For time, catalogue en modification, nom Superset / Tri-set / Giant set.
- Documents : registre ch07 D-572 ; Formats § 9.9 (§ 9.4 annoté) ; prompt `docs/PROMPT-CLAUDE-CODE-FORMATS-RECETTE-2026-11-25.md`. Figma : aucun écran modifié.
- Non traité : écrans Figma correspondants (aucun dessiné), Giant set à 5 mouvements (appliqué « 4 et plus »), doc 13 non revue.
- Vérification sur iPhone à faire : chaque point du prompt.
- Tests : non applicables.

## Complément 25/11/2026 (suite 8) — Modale d'exercice conservée (D-571 point 1 non retenu, classe B)
- Décision de Hermann (25/11/2026) : la faisabilité d'une page unique intégrant les réglages d'exercice n'est pas établie ; des modales allégées, au format commun avec l'exercice libre, constituent déjà une amélioration.
- Documents : registre ch07 D-571 (point 1) et D-572 (point 9), annotations de la ligne « Constat c » et des documents 08 et 10 ; Formats §§ 9.8 et 9.9 ; deux prompts ajustés.
- Tests : non applicables.

## Complément 26/11/2026 (suite 9) — Navigation, titre des modales, HIIT, écran des formats, phases (D-573, classe B)
- Décisions explicites de Hermann (25-26/11/2026) : appui sur la carte = modale allégée, appui sur la ligne « N tours alternés / groupés » = page globale du format ; titre de modale = nom du mouvement ; format HIIT ; ordre et sous-titres des formats ; règle des phases. Exercice hors circuit sans page : formulé par Claude ; aucun indice visuel ajouté, à juger au test.
- Figma (Prototype MVP) : 47 titres de modales (composant d'en-tête et instances) ; 2 écrans HIIT conservés (Récapitulatif, Modale exercice ; valeurs 40 s / 20 s, 12 min) ; modales HIIT, 30/30 et Tabata (×2) complétées : Cadence et Objectif de répétitions facultatif (D-572) ; écran des formats (HIIT, ordre, sous-titres) ; modale libre finalisée.
- Documents : registre ch07 D-573 (D-571 point 1, D-572 point 9, Constat c annotés) ; Formats § 9.10 (§ 9.8 annoté) ; docs 08, 10 et PRODUCT annotés ; deux prompts mis à jour.
- Complément 26/11 (D-573 points 7 à 9) : présentation des modales de paramètres (en-tête sans trait, zone colorée, titre), regroupement des lignes Tabata/30-30/HIIT, lignes AMRAP (Rôle, objectif par tour grisé en « À l'échec »). Figma : 46 modales ; fond = composition de la séance.
- Non traité : intervalle partagé à ajouter dans la modale « Dans chaque intervalle » (Figma) ; application de la règle des phases aux autres écrans « Création activité — Paramètres » ; écran « Séance » HIIT ; doc 13 non revue.
- Vérification sur iPhone à faire : parcours carte → page → modale et retours ; titre tronqué ; HIIT ; écran des formats.
- Tests : non applicables.

## Complément 26/11/2026 (suite 10) — Fermeture de la modale des paramètres (D-574, classe B)
- Décision explicite de Hermann : la poignée (barre au-dessus du titre) est retirée des 47 modales « Paramètres d'exécution » (Figma) ; fermeture par la croix ou la coche ; glissé vers le bas désactivé.
- Documents : registre ch07 D-574 ; Formats § 9.10 ; prompt de recette (point général 4 bis).
- Non traité : les 22 autres modales conservent la poignée dans Figma (geste non revu).
- Vérification sur iPhone à faire : aucun glissé ne ferme la modale.
- Tests : non applicables.

## Complément 26/11/2026 (suite 11) — Pages Tabata/30-30/HIIT/Renforcement et modale du Renforcement (D-575, classe B)
- Décisions explicites de Hermann (Figma, 26/11/2026) ; registre ch07 D-575 ; Formats § 9.10 ; prompt de recette (point 4 ter).
- Figma : 5 pages Récapitulatif modifiées ; écran « Renforcement — Modale exercice » créé (aucune modale Renforcement n'existait) ; ligne Pause ajoutée par moi pour porter la colonne Pause.
- À arbitrer : « Nombre de séries » global de la page Renforcement conservé en plus du nombre par mouvement ; Superset et Progression sans modale.
- Vérification sur iPhone à faire : lecture de la charge sous l'intervalle.
- Tests : non applicables.
- Complément (suite 11 bis) : première colonne « Séries » du Renforcement, ligne globale « Nombre de séries » supprimée, charge sous Départ (3 pages Death by), dernière colonne des tableaux alignée à droite (Tabata, 30/30, HIIT, Renforcement, Death by). Non traité : tableaux EMOM, AMRAP, Superset, Progression.
- Complément (suite 12, D-573 point 2) : titre de la modale sur deux lignes au lieu de « … » (composant d'en-tête, Figma) ; Progression : Durée totale après Exécution (Figma). Non traité : durée totale dans la zone de contexte (collision avec l'illustration, en attente d'arbitrage).
- Complément (suite 13, D-575 point 4) : durée totale de la zone de contexte alignée à droite, en noir, devant l'illustration (132 occurrences dans Figma).
- Complément (suite 14, D-575 point 3 bis) : Renforcement, nombre de séries propre à chaque mouvement « À la suite », commun et lié « En alternance » (décision de Hermann, 26/11/2026). Figma inchangé.

## Complément 26/11/2026 (suite 15) — Exécution d'un exercice : permutation des vues et flèches média (D-576, classe B)
- Décisions explicites de Hermann : glissé horizontal = changement de vue (haut et bas) ; boutons ⇄ conservés ; changement de média par flèches gauche/droite ; galerie à plusieurs médias conservée.
- Documents : registre ch07 D-576 (D-203 annoté) ; CONCEPTION-EXECUTION-MEDIA §§ 4-5-6 et critère 4 annotés ; docs 03, 08 et PRODUCT annotés (texte d'origine conservé).
- Figma : boutons ⇄ ajoutés sur « P-Exécution d'un exercice — Démarrée » ; flèches média précédent/suivant ajoutées dans les 12 variantes du composant « Zone d'exécution — retournements » (donc sur les écrans qui l'utilisent). Bouton Réglages (illustration Expo) retiré de 24 écrans.
- Non traité : boutons ⇄ sur les autres écrans d'exécution (déploiement après validation de « Démarrée »).
- Vérification sur iPhone à faire : seuil du glissé, absence de conflit avec le défilement.
- Tests : non applicables.

## Complément 26/11/2026 (suite 16) — Retrait des boutons ⇄ sur tous les écrans d'exécution (D-576, classe B)
- Décision explicite de Hermann : plus aucun symbole ⇄ ; la permutation des vues se fait uniquement par glissé ; les flèches ‹ › de changement de média sont conservées.
- Documents : registre ch07 D-576 point 2 reformulé ; CONCEPTION-EXECUTION-MEDIA § « bouton de changement de face » annoté.
- Figma : 76 boutons ⇄ retirés (variantes du composant « Zone d'exécution — retournements » et écrans) ; vérifié sur 4968:8188 et 4997:6113.
- Vérification sur iPhone à faire : découvrabilité du glissé.
- Tests : non applicables.

## Complément 26/11/2026 (suite 17) — Média plein écran : phase dans le cadre flottant (classe B)
- Décision explicite de Hermann : la phase s'affiche à côté du côté, séparée par un point centré.
- Document : CONCEPTION-EXECUTION-MEDIA § 8 (contenu du cadre flottant).
- Figma : « Côté droit · Contracter » sur « Média plein écran » ; icône de rétrécissement recentrée dans son cercle (correction de conformité, rien à documenter).
- Tests : non applicables.

## Complément 26/11/2026 (suite 18) — Média : bouton d'extension et flèches en plein écran (D-576 point 4, classe B)
- Décisions explicites de Hermann : le média reste à la taille du demi-écran tant que le bouton d'extension n'est pas actionné ; flèches de changement de média présentes en plein écran.
- Documents : registre ch07 D-576 (point 4) et D-203 annoté ; CONCEPTION-EXECUTION-MEDIA § 7.
- Figma : flèches précédent/suivant ajoutées sur « Média plein écran ».
- Vérification sur iPhone à faire : appui sur le média sans effet (seul le bouton d'extension ouvre le plein écran).
- Tests : non applicables.

## Complément 27/11/2026 (suite 19) — Écran « Avant la séance » (D-577, classe B)
- Décisions explicites de Hermann : contenu (nom, suite des circuits et cycles avec formats, Commencer, Retour, échelle de douleur, « Ne plus afficher ») ; « Ne plus afficher » seulement si l'option douleur n'est pas active.
- Documents : registre ch07 D-577 ; ch13 table des écrans et contradiction D-427 résolue.
- Figma : travail fait directement sur « P-Avant la séance — Douleur » (8921:35275) : en-tête DSF (retour, nom de la séance, sans trait), liste en lignes des exercices avec format, échelle obligatoire (libellé et légende sous l'échelle), Commencer inactif. Les écrans créés en doublon puis supprimés ne subsistent pas. États à dessiner : sans option douleur (avec « Ne plus afficher »), douleur choisie.
- À CLARIFIER : emplacement de réactivation de l'affichage ; affichage éventuel par-dessus l'écran du compte à rebours (non retenu pour l'instant).
- Vérification sur iPhone à faire : défilement de la séquence sous la zone douleur ; développement existant à aligner sur D-427 (douleur obligatoire).
- Tests : non applicables.
- Complément (suite 19 bis, D-577 point 4) : deux versions de l'écran (première séance, séances suivantes d'un parcours) ; douleur demandée une fois, appliquée à tout le parcours. Version des séances suivantes non dessinée. Fusion avec « Exécution d'une séance — Initial — Enchaînement (proposition) » annoncée par Hermann.
- Complément (suite 19 ter, D-577 point 5) : écran d'exécution en fond sous voile vert, contenu sur carte blanche (Figma 8921:35275).
- Complément (suite 19 quater, D-577 point 5) : textes de la liste agrandis (22 pt), titre non agrandi (26 pt), espace supplémentaire avant chaque bloc circuit / format (Figma 8921:35275). Classe B ; tests non applicables.
- Complément (suite 19 quinquies) : marge basse de la carte de séquence augmentée sous le dernier exercice (Figma 8921:35275) ; pas de règle fonctionnelle (D).
- Complément (suite 19 sexies, D-577 point 1) : liste sans la mention « alternées » ; cycle libellé « Cycle · N passages » (Figma 8921:35275). Classe B ; tests non applicables.
- Complément (suite 19 septies, D-577 point 1) : libellés « Circuit libre » et chiffre en premier (« 2 passages · Cycle », « 3 tours · Circuit libre », « 8 tours · Tabata »), à l'essai (Figma 8921:35275). Classe B ; tests non applicables.
- Complément (suite 19 octies, D-577 point 1) : cycle libellé « 2 cycles » (et non « 2 passages · Cycle ») (Figma 8921:35275). Classe B ; tests non applicables.
- Complément (suite 19 nonies) : espacement vertical resserré entre exercices consécutifs uniquement, autres écarts inchangés (Figma 8921:35275) ; pas de règle fonctionnelle (D).
- Complément (suite 19 decies, D-577 point 5) : libellé « Douleur ressentie avant la séance » en gras 22 pt, comme les cycles (Figma 8921:35275). Classe B ; tests non applicables.
- Complément (suite 19 undecies, D-577 point 5) : carte de séquence extensible vers le haut, puis défilement de la liste sous un titre (nom de la séance / du parcours) toujours visible. Le titre centré est le nom de la séance ou du parcours (et non le premier exercice) ; à confirmer. Non dessiné ; à vérifier sur iPhone. Classe B ; tests non applicables.
- Complément (suite 19 duodecies, D-577 point 1) : nom du format en majuscules (« 8 tours · TABATA »), « Circuit libre » sans format ; essai exercices en gras abandonné, structure en gras conservée (Figma 8921:35275). Classe B ; tests non applicables.
- Complément (suite 19 terdecies, D-577 point 5) : case de douleur choisie lisible sur le vert (fond jaune vif, sans liseré, chiffre en gras) (Figma 8921:35275). Classe B ; tests non applicables.
- Complément (suite 19 quaterdecies, D-577 points 2 et 5) : légendes « Aucune » / « Maximale » retirées ; cases 0–10 colorées du vert au rouge ; chiffre choisi en case nettement agrandie, chiffre plus gros et ombre portée, sans liseré ; échelle recentrée entre libellé et bouton. Polices : carte et bouton en Roboto ; l'écran d'exécution en fond garde Roboto Condensed et Inter. Classe B ; tests non applicables.
- Complément (suite 19 quindecies) : polices de l'écran harmonisées en Roboto (fond d'exécution compris) ; capture images/figma-8921-35275.png (ch06) remplacée par la version à jour. Classe B ; tests non applicables.
- Complément (suite 19 sexdecies, D-577 point 4) : écran « Exécution d'une séance — Initial — Enchaînement (proposition) » (12716:25405) remplacé par la présentation du nouvel écran, sans échelle de douleur (carte de liste ancrée au-dessus d'une carte de départ, bouton « 2ème séance du parcours »). DSF-AGENDA-PLANNING annoté. Classe B ; tests non applicables.
- Complément (suite 19 septdecies, D-577 point 4) : écran d'enchaînement en un seul grand cadre vert centré (liste + bouton) ; libellé « Appuyer pour démarrer la 2ème séance » (sans « du parcours »). Classe B ; tests non applicables.
- Complément (suite 20, livraison) : DSF `docs/DSF-AVANT-SEANCE-2026-11-27.md` créé ; ch13 (lignes 8921:35275 et 12716:25405), ch06 (capture 12716:25405 ajoutée), ch07 D-577 alignés ; prompt `docs/PROMPT-CLAUDE-CODE-AVANT-SEANCE-2026-11-27.md` rédigé. Figma : écrans 8921:35275 et 12716:25405 à jour, polices Roboto. Classe B ; tests non applicables ; vérification sur iPhone à faire.
- Complément (suite 20 bis, D-577 point 5) : titre à égale distance du haut du cadre et d'une ligne de pointillés blancs (écrans 8921:35275 et 12716:25405) ; D-577, DSF Avant la séance, prompt Claude Code et captures ch06 alignés. Classe B ; tests non applicables.
- Complément (suite 20 ter, D-577 point 3) : « Ne plus afficher cet écran » = case à cocher en fin du premier cadre vert (liste), plus petite, hors option douleur uniquement ; non dessinée ; réactivation toujours À CLARIFIER. D-577, DSF et prompt alignés. Classe B ; tests non applicables.
- Complément (suite 20 quater) : case « Ne plus afficher cet écran » dessinée en fin du premier cadre vert de 8921:35275 (illustration ; absente avec option douleur) ; capture ch06 et DSF mis à jour. Classe B ; tests non applicables.
- Complément (suite 20 quinquies) : case « Ne plus afficher cet écran » déplacée hors du cadre vert, entre les deux cadres (texte vert foncé) ; titre sur deux lignes s'il est trop long (règle, non dessinée). D-577, DSF, prompt, capture ch06 alignés. Classe B ; tests non applicables.
- Complément (suite 20 sexies, D-577 point 3) : réactivation de « Ne plus afficher cet écran » par une entrée dans les Préférences (libellé et place à concevoir). D-577, DSF et prompt alignés. Classe B ; tests non applicables.
- Complément (suite 20 septies, D-577 point 3) : réapparition automatique de l'écran quand l'ordre ou le contenu de la séance change (pas les paramètres d'exécution), en plus de la préférence. D-577, DSF et prompt alignés. Classe B ; tests non applicables.
- Complément (suite 20 octies, D-577 point 3) : réglage « Afficher l'écran avant la séance » (interrupteur) ajouté dans Profil › Préférences, groupe Séance (Figma 1992:684) ; groupe Annonces vocales décalé de 42 pt (fin de liste sous la barre de navigation, défilement). ch13, D-577, DSF, prompt alignés. Classe B ; tests non applicables ; vérification sur iPhone à faire (défilement de l'écran Préférences).
- Complément (suite 20 nonies) : réglage « Afficher l'écran avant la séance » placé en première ligne du groupe Séance, avant « Compte à rebours de la séance ». Classe B ; tests non applicables.
- Complément (suite 20 decies) : réglage renommé « Afficher l'écran de démarrage de séance » (Préférences, 1992:684) ; D-577, ch13, DSF et prompt alignés. Classe B ; tests non applicables.
- Complément (suite 20 undecies, D-577 point 3) : deux niveaux — réglage global Préférences (écran affiché pour toute séance par défaut, désactivé pour aucune) ; case « Ne plus afficher » = cette séance seulement jusqu'à changement de l'ordre ou du contenu des exercices ; capture de la douleur non concernée (forme de l'écran avec option douleur et réglage désactivé : À CLARIFIER). D-577, ch13, DSF et prompt alignés. Classe B ; tests non applicables.
- Complément (suite 20 duodecies, D-577 point 3) : affichage désactivé avec option douleur active = seule la douleur est demandée (cadre douleur et départ sans la liste) ; état à dessiner. D-577, DSF et prompt alignés. Classe B ; tests non applicables.
- Complément (suite 20 terdecies, D-577) : la capture de la douleur ne dépend que du Programme (option douleur). D-577, DSF et prompt précisés. Classe B ; tests non applicables.
- Complément (suite 20 quaterdecies, D-577) : douleur seule = même écran avec uniquement le deuxième cadre centré verticalement (recadrage, non dessiné) ; état sans choix dessiné (13419:1329) : cases identiques, bouton inactif gris à texte plus clair. D-577, DSF, prompt, ch06 alignés. Classe B ; tests non applicables.
- Complément (suite 21, clôture) : DSF, prompt Claude Code (réorganisé : affichage décidé au point 7, état sans choix au point 8), ch13 (ligne 13419:1329), ch06 et D-577 alignés sur l'état final de Figma (8921:35275, 12716:25405, 13419:1329, 1992:684). Classe B ; tests non applicables ; vérification sur iPhone à faire (défilement de la liste, lisibilité sur le voile, case choisie, état inactif, Préférences).
- Complément (suite 22, D-578) : écran « P-Synthèse de séance — Terminée — Évaluation initiale » (1992:8718) recomposé avec la présentation de « Avant la séance » ; conservés : Séance terminée, chiffres de synthèse, boutons de ressenti, commentaire ; retiré : détail de la liste des exercices réalisés ; pas de bouton Retour. D-578 créé ; ch06 (capture) et ch13 alignés. Autres états de la synthèse (ressenti sélectionné, partielle) non repris : à décliner. Classe B ; tests non applicables.
- Complément (suite 22 bis, D-578) : écran de fin de séance 1992:8718 passé à trois cadres (synthèse, ressenti, douleur après + commentaires + Enregistrer en dernier) ; symbole « Séance terminée » aligné sur l'icône « Complétée » de l'Agenda. Classe B ; tests non applicables.
- Complément (suite 22 ter, D-578) : fin de séance 1992:8718, nom de la séance retiré du cadre 1 ; intitulé de la douleur « Douleur ressentie ». Classe B ; tests non applicables.
- Complément (suite 22 quater, D-578) : fin de séance 1992:8718 en un seul cadre vert (synthèse, ressenti, douleur, commentaire) ; Enregistrer hors cadre, taille/position standard. Classe B ; tests non applicables.
- Complément (suite 22 quinquies, D-578) : fin de séance 1992:8718, titres « Comment s'est passée la séance ? » et « Douleur ressentie » à la taille de « Vos commentaires » (Roboto Bold 18). Classe B ; tests non applicables.
- Complément (suite 22 sexies, D-579) : fin de séance 1992:8718, ressenti à cinq niveaux avec cinq visages distincts ; extension aux autres écrans, au composant DS et à la donnée à arbitrer. Classe B ; tests non applicables.
- Complément (suite 22 septies, D-578/D-579) : fin de séance 1992:8718, ordre des ressentis inversé (très mal → très bien), visage très bien (bouche basse, transparente), visage très mal (yeux en croix, langue tirée), Enregistrer conforme au Bouton primaire désactivé du DS (354 × 48, y 802). Classe B ; tests non applicables.
- Complément (suite 22 octies, D-578) : fin de séance 1992:8718, « Des commentaires ? », « exercices terminés », chiffres centrés en deux colonnes, section « Valeurs saisies » (répétitions modifiables, durées non modifiables). Liste des valeurs reprises à préciser. Classe B ; tests non applicables.
- Complément (suite 22 nonies, D-578) : fin de séance 1992:8718, symbole à cheval sur le bord haut du cadre, trois zones (statut / données enregistrées / feedback) séparées par un trait fin. Classe B ; tests non applicables.
- Complément (suite 22 decies, D-578) : fin de séance 1992:8718, durée au format 16’30’’, plus d'espace entre questions et réponses, pointillés remplacés par un trait vertical entre durée et exercices. Classe B ; tests non applicables.
- Complément (suite 22 undecies, D-578) : fin de séance 1992:8718, « Valeurs saisies » en colonnes par tour/série pour un exercice à plusieurs tours ou séries (maquette : Squats assistés en 3 séries, Gainage en valeur unique). Classe B ; tests non applicables.
- Complément (suite 22 duodecies, D-578) : fin de séance 1992:8718, durée du gainage au format 00’45’’ (règle : toutes les durées en minutes’secondes’’). Classe B ; tests non applicables.
- Complément (suite 22 terdecies, D-578) : fin de séance 1992:8718, « Valeurs saisies » remises en une ligne par exercice dans la maquette (trois exercices à valeur unique) ; la règle des colonnes par tour ou série pour un exercice à plusieurs tours reste inscrite dans D-578. Classe B ; tests non applicables.
- Complément (suite 22 quaterdecies, D-578) : présentation en colonnes par tour/série essayée puis écartée par Hermann ; maquette remise en une ligne par exercice ; mise en forme des exercices à plusieurs tours/séries à arbitrer. Classe B ; tests non applicables.
- Complément (suite 22 quindecies, D-578) : fin de séance 1992:8718, durée du gainage dans un cadre de même format que les répétitions ; modifiable = champ plein blanc, non modifiable = cadre en pointillés. Classe B ; tests non applicables.
- Complément (suite 22 sexdecies, D-578) : fin de séance 1992:8718, bouton photo (icône appareil, rond vert) dans le champ des commentaires ; nombre de photos, aperçu, conservation et partage à clarifier. Classe B ; tests non applicables.
- Complément (suite 23, D-580) : écran de fin de séance terminée validé (capture 1992:8718 mise à jour, bouton photo inclus) ; déclinaisons « partielle » (13441:48061, remplace 4760:6448) et « arrêtée » (13441:48253) créées sur la même présentation ; ch06, ch13 et registre D-580 alignés. Classe B ; tests non applicables.
- Complément (suite 24, D-580/D-581) : états de couleur validés (orange partielle, rouge arrêtée, cadres propres à chaque état, sans liseré sur les symboles, contour fin sur l'échelle de douleur de l'écran arrêté) ; quatre anciens écrans de synthèse supprimés (1992:8780, 4760:6500, 8921:35340, 8925:15593), rangée resserrée ; ch06, ch13, PRODUCT.md et registre D-581 alignés. À clarifier : devenir de l'effort perçu 1–10. Classe B ; tests non applicables.
- Complément (suite 25, D-577/D-581) : écrans « Avant la séance » (8921:35275, 13419:1329, 12716:25405) : douleur remise dans le cadre vert unique avec trait de séparation (22 %), bouton remis hors du cadre en Bouton primaire du DS (354 × 48, y 802), case « Ne plus afficher » au-dessus du bouton ; DSF, prompt Claude Code, D-577 alignés. Localisation de la douleur : plus de zone normée, au mieux un commentaire (D-581). Classe B ; tests non applicables.
- Complément (suite 26, D-581, classe B) : décision de Hermann du 27/11/2026 — l'effort perçu (D-427) est le Ressenti à cinq niveaux (D-579) ; pas d'échelle 1–10 distincte. D-581 mis à jour ; le point À CLARIFIER est levé. Aucun test applicable (documentation).
- Complément (suite 27, D-577, classe B) : « Ne plus afficher cet écran » placée dans un second cadre accroché sous la carte (8921:35275, 13419:1329) ; même largeur et mêmes coins, vert un peu plus foncé. DSF, prompt Claude Code, D-577 et captures alignés. Aucun test applicable (documentation).
- Complément (suite 28) : prompt Claude Code des écrans de fin de séance (D-578 à D-581, D-427) créé : docs/PROMPT-CLAUDE-CODE-FIN-SEANCE-2026-11-27.md, avec rappel de la correction de l'écran « Avant la séance ». Aucun test applicable (documentation).
- Complément (suite 29, D-579, classe B) : décision de Hermann du 27/11/2026 — le ressenti prend cinq valeurs partout, donnée enregistrée comprise. Propagé : D-579, D-427 (ch07), ch04, 05, 08, 09, 10, 11, 13, PRODUCT (« triétat » / « trois choix » remplacés, annotation datée) ; prompt de fin de séance : plus d'arbitrage, modèle adapté. Aucun test applicable (documentation).
- Complément (suite 30, D-579) : aucune donnée de ressenti à migrer (champ jamais renseigné) ; D-579 et prompt de fin de séance précisés. Aucun test applicable (documentation).
- Complément (suite 31, D-577/D-578, classe B) : décision de Hermann du 27/11/2026 — douleur avant demandée une fois (séance 1) ; pour les séances suivantes, douleur avant = douleur ressentie saisie à la fin de la précédente ; écran de fin complet à chaque fin de séance d'un parcours. D-577 et prompts Avant la séance / Fin de séance mis à jour. Aucun test applicable (documentation).
- Complément (suite 32, D-578, classe B) : décision de Hermann du 27/11/2026 sur la photo de fin de séance — une photo, aperçu après la prise, conservation locale privée, partage optionnel (consentement par photo, destinataires définis par la relation), retrait possible à tout moment. D-578 et prompt de fin de séance mis à jour ; emplacement de l'option de partage À CLARIFIER. Aucun test applicable (documentation).
- Complément (suite 33, D-578, classe B) : décision de Hermann du 27/11/2026 — partage de la photo automatique selon les règles de la relation (paramètre « inclure la photo », désactivé par défaut), aucun bouton de partage dans l'écran de fin, ligne d'information sous la photo, retrait depuis la séance enregistrée. D-578 et prompt de fin de séance mis à jour ; plus de point À CLARIFIER sur la photo. Aucun test applicable (documentation).
- Complément (suite 34, D-578, classe B) : décisions de Hermann du 27/11/2026 — valeurs saisies par série (une colonne par série, trois visibles, disposition des exercices inchangée, nom sur deux lignes si besoin), répétitions corrigées enregistrées sur la série concernée, sans total ni report d'écart. Figma 13461:27870. D-578 et prompt de fin de séance mis à jour. Aucun test applicable (documentation).
- Complément (suite 35, D-578) : décision du 28/11/2026 — champ « répétitions faites » ajouté au résultat de chaque série, écrit à l'Enregistrer pour toutes les séries affichées (valeur figée, une seule valeur par série) ; prompt de fin de séance mis à jour. Aucun test applicable (documentation).
- Complément (suite 36, classe C) : analyse de la navigation globale et concept proposé (`docs/ANALYSE-NAVIGATION-GLOBALE-2026-11-29.md`), non décidée ; cinq points À CLARIFIER (A à E). Aucune règle créée. Aucun test applicable (documentation).
- Complément (suite 37, classe B) : récapitulatif « À l'échec » (Figma `12444:26981`) aligné sur Renforcement — colonne Séries par mouvement, charge sous l'objectif, plus de ligne « Nombre de séries », pause au changement de côté si bilatéral ; doc Formats annotée. Aucun test applicable (documentation).
- Complément (suite 38, classe B) : carte d'exercice de la Composition à deux lignes (D-582) — composant Figma `11810:2159` modifié (56 pt, photo 48, sans niveau/catégorie/zones), DSF `docs/DSF-CARTE-EXERCICE-DEUX-LIGNES-2026-11-29.md`, registre, ch12, spec Catalogues annotés, prompt `docs/PROMPT-CLAUDE-CODE-CARTE-EXERCICE-2026-11-29.md`. Non fait : recalage des rails/aplats/pastilles des écrans Figma de Composition sur 56 pt. Aucun test applicable (documentation).
- Complément (suite 39, classe B) : rails, repères, fonds de Circuit/Cycle et points d'arrêt recalés sur 128 écrans de Composition du Prototype MVP après le passage à la carte de 56 pt (axe du rail à x=24, centre de la photo de 48) ; DSF et prompt annotés. Aucun test applicable (documentation).
- Complément (suite 40, classe B) : en-têtes de Circuit/Cycle des écrans de Composition — chevron à gauche du nom, durée alignée à droite sur la valeur du compte à rebours ; DSF carte d'exercice annoté. Aucun test applicable (documentation).
- Complément (suite 41, classe B) : ligne du Cycle de la Composition corrigée dans Figma (repère centré dans son anneau sur l'axe du rail, alignements) ; DSF carte d'exercice et prompt Claude Code complétés (en-têtes de Circuit et de Cycle). Aucun test applicable (documentation).
- Complément (suite 42, classe D) : fusion de `origin/main` (`1f25d31a`, ligne de recette) dans cette branche ; 10 conflits documentaires résolus en retenant les versions de `main` (déjà renumérotées le 24/11), sauf le chapitre 04 (ressenti à cinq niveaux conservé) et les contrats d'écran (écrans « Avant la séance » conservés). Mes décisions D-574 à D-582 entrent en collision avec D-577 à D-580 de `main` : renumérotées D-609 à D-617 (registre, chapitre 07, « Renumérotation du 29/11/2026 », avec la table des commentaires du code non modifiés). Aucun fichier de code touché. Aucun test applicable (documentation).
## Renumérotation du 24/11/2026 (consolidation)

Historique de ce rapport non réécrit. Les décisions de cette branche citées ci-dessus sont renumérotées à la fusion dans la consolidation : D-560 → **D-577** (période d’un programme), D-561 → **D-578** (routines d’un programme), D-562 → **D-579** (rattachement d’un programme), D-563 → **D-580** (nom des routines unique parmi les actives). D-528 à D-542 sont inchangées. Table complète : registre, chapitre 07, « Renumérotation du 24/11/2026 (consolidation) » ; rapport `2026-11-24_CONSOLIDATION-2411.md`.
