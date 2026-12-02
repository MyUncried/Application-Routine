# Claude Code — en-têtes de Circuit et de Cycle, Liste / Déroulé, clavier de saisie des séries, abandon de format, et cahier de recette (02/12/2026)

Mission : appliquer D-618 à D-623 (chapitre 07 de `docs/Specifications-fonctionnelles/`, branche `docs/planification-grille-creneaux`, commit `0b19f959`, à lire sans la fusionner) et `docs/DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md`. Lis aussi `docs/AGENTS.md` (Expo v57 : lire les docs versionnées avant de coder) et `CLAUDE.md`. Commits dédiés, sans fusion.

Références Figma (page Prototype MVP, rangée y = 8300 pour les Propositions) : « Proposition 1a » `13531:24258`, « 1b » `13635:24341`, « 9a » `13531:24564`, « 9b » `13650:24348`, « 4 » `13547:24251`, « 5 » `13745:24860` ; contrôle Liste / Déroulé `13733:24539` (liste condensée) et `13733:24547` (déroulés affichés) ; écran d'abandon « Exécution d'une séance — AMRAP — En pause (arrêt ou abandon du format) » `13755:24887`. Les anciens écrans sont archivés dans la section « Archive — Composition et formats avant refonte ». Si un point du code diffère déjà de ces écrans, applique l'écran et signale-le ; si le code est déjà conforme, ne change rien.

## Partie 1 — Développement

1. **En-tête de Circuit (D-618).** Deux lignes : « Circuit » (avec le chevron avant le nom), puis la nature (« Séries groupées » / « Séries alternées »). À droite, sur la première ligne : « N tours » (le chiffre en Inter Bold 18 bleu, à la taille de la durée, centré verticalement sur la ligne de la durée ; l'unité en 13) puis la durée. Aucune information de repos dans l'en-tête.
2. **Repos entre les tours (D-618).** Ligne de fin du Circuit, affichée quand le Circuit a plusieurs tours et un repos : sablier « Récupération » (11 pt) encerclé (rond de 20, trait `#7A7A80`) centré sur le rail, « Repos entre les tours » à x = 56 dans la séquence, trait horizontal de même style que le rail (1,33 pt, `#7A7A80`), durée modifiable à droite (« 1’00’’ », SemiBold 13, bleu). Vérifie si un élément de repos existe déjà dans le modèle ; ne crée pas de nouveau stockage.
3. **Cycle (D-619).** Le Cycle s'affiche au-dessus des formats et du Circuit qu'il enveloppe ; ligne « Cycle A », « N passage(s) » à droite, durée. Alignement : « N passage(s) » et « N tours » ont le même bord gauche, sur le chiffre (x = 207 à la référence 402, soit 183 dans la séquence). Calcule-le depuis la mise en page réelle, ne recopie pas la constante. Espace avant la première carte : 50 sous la bande du Cycle, 57 sous celle du Circuit ; lignes centrées verticalement.
4. **Durées de Circuit et de Cycle (D-620).** Gris ton sur ton avec le fond : `rgb(172,175,194)` sur le Circuit, `rgb(150,154,182)` sur le Cycle. Les durées des cartes restent en noir.
5. **Zone de contexte (D-621).** Le contrôle segmenté Liste | Déroulé (« Liste » sélectionnée à gauche, pastille blanche de 72 × 24, cercle de 20 avec le symbole de bascule 12 × 12) remplace la puce Étiquette. Vérifie si ce contrôle existe déjà dans l'application (il est identique à celui de l'application réelle) et réutilise-le. La conservation de l'Étiquette de séance n'est pas arbitrée : ne supprime ni la modale Étiquettes ni son modèle ; si la puce est le seul point d'accès actuel, laisse-la en l'état et signale-le dans le rapport (À CLARIFIER), sans inventer d'emplacement.
6. **Saisie des séries (D-622).** Propositions 4 et 5 : clavier numérique iOS sans feuille, sans voile, sans barre d'action ; contenu remonté pour que le champ reste au-dessus de la barre du clavier (focus sur « Séries » puis sur « Répétitions »). La barre du clavier a quatre emplacements égaux : Précédent en 2, Suivant en 3, Fermer en 4, l'emplacement 1 vide. Ne l'applique que si le mécanisme actuel de la barre le permet sans remplacer la primitive native ; sinon, arrête-toi en `NATIVE_PRIMITIVE_EXCEPTION_REQUIRED` pour ce seul point. Les barres des écrans AMRAP et Progression, déjà développées, ne changent pas.
7. **Abandon de format (D-623).** Dans l'état En pause d'un format (Death by, AMRAP, For time, EMOM seulement ; Tabata et les départs rapides n'ont pas d'identité de format, comportement inchangé) : pas de reprise, Pause désactivé ; le bouton d'arrêt rouge à gauche arrête la séance (inchangé) ; à droite, « Abandon format » (rond de 72, texte et liseré bleus, libellé sur deux lignes) remplace Suivant / Tour. Il clôt le format avec son résultat partiel marqué incomplet, par la feuille de fin existante (« Fin du Death by » et équivalents), puis lance l'élément suivant, sans retour possible. Il n'apparaît que s'il reste un élément après le format. Le Suivant / Tour de l'écran en cours d'exécution et le Suivant d'un exercice libre ne changent pas.

Baseline gelée :
- PRESERVE : modèle et stockage, calculs de durée, de tours et de passages, règles de prescription, gestes (appui, appui long, glissé, déplacement, placement), accessibilité, carte d'exercice à deux lignes (D-617), claviers AMRAP et Progression, modale Étiquettes, Arrêt de la séance, feuilles de fin existantes.
- CHANGE : présentation des en-têtes de Circuit et de Cycle, ligne de repos, couleurs de durée, contrôle de la zone de contexte, barre du clavier des Propositions 4 et 5, état En pause des formats.
- FORBIDDEN : remplacer une primitive native par une imitation, toucher aux calculs ou au stockage, réécrire les tests en masse. Tout besoin hors périmètre → `SCOPE_EXPANSION_REQUIRED`.

Accessibilité : le bouton « Abandon format » est annoncé avec son effet (« Abandonner le format et passer à l'exercice suivant ») ; les chiffres « N tours » / « N passages » restent annoncés avec leur unité.

Tests : en-tête sur deux lignes, chiffre de « N tours » à la taille de la durée ; ligne de repos présente seulement avec plusieurs tours et un repos ; alignement de « N passage(s) » et « N tours » sur le même bord gauche ; couleurs des durées ; contrôle Liste | Déroulé à la place de la puce, bascule entre les deux états ; « Abandon format » visible en pause, absent sur le dernier élément, résultat partiel marqué incomplet puis élément suivant lancé, Pause désactivé. Une suite verte ne remplace pas la validation sur iPhone.

## Partie 2 — Cahier de recette

Repère le cahier de recette de la Composition / de l'exécution dans le dépôt ; ajoute (sans toucher aux autres sections) les cas ci-dessous, avec le résultat attendu et une case de résultat vide. Si le cahier n'est pas dans le dépôt, dis-le et fournis le texte dans le rapport.

| N° | Cas | Résultat attendu |
|---|---|---|
| A1 | Circuit de 2 tours avec repos | En-tête sur deux lignes ; « 2 tours » au chiffre bleu gras ; durée en gris ; ligne « Repos entre les tours » en bas, sablier sur le rail |
| A2 | Circuit sans repos ou à un tour | Aucune ligne de repos |
| A3 | Cycle au-dessus d'un format et d'un Circuit | « Cycle A » ; « 1 passage » et « 2 tours » alignés sur le chiffre ; durée du Cycle en gris |
| A4 | Passage à 10 tours / 10 passages | Les deux restent alignés sur le chiffre, le texte s'étend vers la droite |
| A5 | Zone de contexte de la Composition | Contrôle Liste | Déroulé, « Liste » à gauche sélectionnée ; plus de puce Étiquette |
| A6 | Toucher le symbole de bascule | Les illustrations de déroulé apparaissent / disparaissent sur les cartes |
| B1 | Saisie du nombre de séries au clavier | Clavier iOS seul, sans feuille ni voile ; le champ reste visible ; barre : Précédent, Suivant, Fermer |
| B2 | Suivant depuis « Séries » | Le focus passe à « Répétitions » |
| C1 | Death by suivi d'un autre exercice : Pause | Arrêt rouge à gauche, Pause désactivé, « Abandon format » à droite |
| C2 | Appui sur « Abandon format » | Feuille de fin avec le résultat partiel ; l'exercice suivant démarre ; aucun retour |
| C3 | Appui sur l'Arrêt en pause | La séance s'arrête (inchangé) |
| C4 | Dernier élément de la séance : Pause | Pas de bouton « Abandon format » |
| C5 | AMRAP, For time, EMOM : Pause | Mêmes boutons qu'en C1 ; Tabata : comportement inchangé |
| C6 | Exercice libre | Son Suivant garde son sens ; aucun « Abandon format » |

Livraison : classe de synchronisation A (le code rejoint D-618 à D-623). Rapport de mission dans `.github/orchestration/reports/` avec PRESERVE / CHANGE / FORBIDDEN démontrés, commit, état Git. À vérifier sur iPhone : lisibilité des en-têtes sur deux lignes, alignement du chiffre des tours et des passages, ligne de repos sur le rail, durées en gris, contrôle Liste | Déroulé et sa bascule, barre du clavier à quatre emplacements, état En pause et « Abandon format ».
