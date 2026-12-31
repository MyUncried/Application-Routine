# Filtre Format — option « Uniquement ces formats » (31/12/2026)

## Décision de Hermann (recopiée textuellement)

> Filtre Format du catalogue des séances — option « Uniquement ces formats » (Hermann, 31/12/2026). Classe B, règle : registre D-731, Figma « Catalogue des séances — Menu Format — Uniquement ces formats (proposition) ».
>
> Besoin : retrouver les séances d'un format exclusif, par exemple celles faites seulement d'exercices libres.
>
> 1. Menu Formats (sous la pastille Format) : sous les puces, un trait, puis une ligne « Uniquement ces formats » avec un interrupteur iOS natif (primitive native, pas d'imitation), aide grise 11 « Séances faites seulement des formats cochés », un trait, puis le total « N séances correspondantes » existant.
> 2. Règle (fonction pure, testée) :
>    - désactivé (défaut) : inchangé, la séance contient au moins un format coché ;
>    - activé : formats de la séance ⊆ formats cochés, avec au moins un format coché. Libre seul → séances 100 % libres ; Tabata + Libre → séances faites de Tabata et/ou de libre uniquement.
> 3. La ligne n'apparaît que si au moins un format est coché ; tout décocher désactive l'option. [« La ligne n'apparaît que si au moins un format est coché » — remplacé le 31/12/2026 par « afficher l'interrupteur par défaut (non actif) », voir Recette du 31/12/2026.]
> 4. Pastille Format, option active : « <format> seul » (un format), « N formats seuls » (plusieurs).
> 5. Total « N séances correspondantes » calculé avec l'option ; compteurs des puces inchangés. [« compteurs des puces inchangés » — remplacé le 31/12/2026 par « les chiffres des pastilles doivent refléter l'activation ou pas de l'interrupteur », voir Recette du 31/12/2026.]
> 6. Même option, état partagé, dans la section Format de la feuille Filtres (SessionFilterSheet) et dans les filtres de l'onglet Routines (JournalScreen, « N routines correspondantes »). Réinitialiser remet l'option à désactivé.
>
> PRESERVE : couleurs et ordre des puces, autres dimensions de filtre, tri, recherche.
> FORBIDDEN : modale supplémentaire.
>
> Recette iPhone : Libre + option → seules les séances sans aucun format ; Tabata + option → séances 100 % Tabata ; Tabata + Libre + option ; option puis tout décocher → option désactivée ; même chose depuis la feuille Filtres et l'onglet Routines. Pas de test de migration, pas de contrôle du rendu.

## Mise en œuvre

- Critère `onlyMovementFormats` des filtres des Séances (`SessionCatalogueFilters`), porté par le même état que les formats cochés (`movementFormats`) : menu Format, feuille Filtres et onglet Routines lisent et écrivent le même état.
- Règle pure `matchesMovementFormats(projection, formats, only)` : désactivé, au moins un mouvement dans un format coché (inchangé) ; activé, en plus, tous les mouvements dans un format coché. Libre = mouvement sans format (notion existante `FREE`).
- [Remplacé le 31/12/2026 : `withOnlyMovementFormats` n'active l'option qu'avec au moins un format coché.] Depuis la recette du 31/12/2026, l'interrupteur s'active même sans format coché, sans effet tant qu'aucun format n'est coché (`isOnlyMovementFormats`) ; `withSessionDimension(…, "formats", ∅)` la désactive (dernière puce décochée, « Effacer (N) », croix de la pastille). Feuille Filtres : décocher le dernier format la désactive ; Réinitialiser repart des filtres vides.
- [Remplacé le 31/12/2026 : compteurs des puces Format calculés sans l'option (`withoutOwnFormatOption`), comme avant.] Depuis la recette du 31/12/2026 : `optionCountFilters`, voir plus bas. Les compteurs des autres dimensions appliquent le filtre Format en vigueur, option comprise (règle des facettes existante).
- Interrupteur : `Switch` de React Native (UISwitch natif iOS), couleurs et alignement communs des interrupteurs de l'application (`switchOffColors`, `switchNudge`), ligne entière touchable (`OnlyFormatsSwitchRow`, partagée par le menu et la feuille).
- Pastille : `formatPillLabel` — « Libre seul », « 2 formats seuls ».
- [Remplacé le 31/12/2026 : filtre par routine de l'Agenda (`RoutineFilterSheet`) non demandé, aucune ligne ajoutée.] Ajouté le 31/12/2026, voir Extension.

## Synchronisation code / documentation

- **Classe B** : D-731 existe sur `docs/programmes-paliers-reconciliation-20261210` (absente de cette branche) ; elle couvre la demande. Complément ci-dessous **préparé, non appliqué** (interprétations à placer sous D-731) :

> D-731, complément du 31/12/2026 (interprétations de mise en œuvre) : une séance sans mouvement n'a aucun format et n'est jamais retenue par le filtre Format, option ou non. Onglet Routines : une routine est retenue quand l'une de ses séances est faite seulement des formats cochés (règle existante : une même séance de la routine porte tous les critères). Les compteurs des autres dimensions appliquent le filtre Format en vigueur, option comprise. Le filtre par routine de l'Agenda ne porte pas l'option. [Remplacé le 31/12/2026 : le filtre par routine de l'Agenda et de l'Historique porte l'option, voir complément 2.]

- Aucun autre document dépendant modifié.

## À CLARIFIER

- [Résolu le 31/12/2026 par Hermann : « Oui c'est ce que je veux ».] Onglet Routines : « faite seulement des formats cochés » est appliqué séance par séance (une séance de la routine suffit). Si Hermann attend « toutes les séances de la routine », la règle est à changer (fonction `matchesJournalFilters`).

## Extension du 31/12/2026 — autres filtres de format

### Demande et corrections de Hermann (recopiées textuellement)

> Cet interrupteur doit exister dans les autres filtres de format (routine, agenda, historique)

Réponse à la question « Onglet Routines : une séance de la routine suffit, ou toutes ? » :

> Oui c'est ce que je veux.

(une routine reste affichée dès qu'une de ses séances est faite uniquement des formats cochés ; même règle pour l'Agenda et l'Historique.)

> À corriger :
> - afficher l'interrupteur par défaut (non actif)
> - les chiffres des pastilles doivent refléter l'activation ou pas de l'interrupteur
> - le bas de l'interrupteur est légèrement tronqué

### Inventaire des filtres Format

- Catalogue des séances : menu Format et feuille Filtres — déjà livrés (D-731).
- Onglet Routines (`JournalScreen`) : menu Format et feuille Filtres (feuille du catalogue) — déjà livrés.
- Agenda et Historique : même modale « Filtrer par routine » (`RoutineFilterSheet`, route `agenda-routine-filter`) — menu Format des pastilles et section Format de sa feuille Filtres (`SessionFilterSheet`, variante `routines`) : **ajoutés**. La modale « Rattacher des routines existantes » d'un programme réutilise cette modale (« identique », 23/11/2026) et porte donc aussi la ligne.
- Non traité : feuille Filtres du catalogue des séances ouvert depuis Planifier (`PlanningSelection`, section Format seule) — non citée par Hermann, inchangée.

### Mise en œuvre

- État : celui de chaque écran — la modale « Filtrer par routine » garde ses filtres en état local (vides à l'ouverture), partagés entre ses pastilles et sa feuille Filtres (aller-retour `requestFilterSheet`). Même critère `onlyMovementFormats`.
- Règle : inchangée, `matchesMovementFormats` via `matchesRoutineFilter` — routine retenue dès qu'une de ses séances est faite uniquement des formats cochés.
- `withRoutineDimension(…, "formats", ∅)` désactive l'option ; bouton rond (tout effacer) et Réinitialiser repartent des filtres vides.
- Pastille : « <format> seul » / « N formats seuls » (`routineDimensionPills`). Total « N routines correspondantes » du menu calculé avec l'option.
- Correction 1 (partout) : ligne toujours affichée, désactivée par défaut ; activée sans format coché : aucun effet sur le filtre (la règle exige au moins un format coché) — interprétation. Tout décocher et Réinitialiser la désactivent.
- Correction 2 (partout) : `optionCountFilters` — interrupteur activé : compteur d'une puce Format = éléments qui resteraient en cochant cette puce en plus des formats cochés, avec l'option (formats ⊆ cochés ∪ {puce}) ; désactivé : inchangé (puce seule). Séances (catalogue), routines (onglet Routines, Agenda, Historique).
- Correction 3 (partout) : marge du bas de la ligne (`paddingBottom` 8) ; l'interrupteur natif est dessiné 7 pt sous son cadre (`switchNudge`) et dépassait la ligne. Primitive inchangée.
- Aide grise : texte existant « Séances faites seulement des formats cochés » (le critère porte sur les séances de la routine).

### Synchronisation

Classe B. Complément 2 de D-731 **préparé, non appliqué** (branche de documentation) :

> D-731, complément 2 du 31/12/2026 (Hermann) : l'option existe aussi dans la modale « Filtrer par routine » de l'Agenda et de l'Historique (menu Format et feuille Filtres). Une routine est retenue dès qu'une de ses séances est faite uniquement des formats cochés (« Oui c'est ce que je veux »), dans l'onglet Routines, l'Agenda et l'Historique. L'interrupteur est affiché par défaut, désactivé, même sans format coché ; activé sans format coché, il n'agit pas. Les chiffres des puces Format reflètent l'interrupteur : activé, chiffre d'une puce = éléments faits uniquement des formats cochés et de cette puce ; désactivé, inchangé. [« La ligne n'apparaît que si au moins un format est coché » ; « compteurs des puces inchangés » — remplacés le 31/12/2026.]

> « Au changement de statut de l'interrupteur la liste du fond d'écran disparaît et réapparaît » (Hermann, 31/12/2026, vidéo : interrupteur basculé sans format coché) — l'interrupteur sans format coché n'entre plus dans la clé du fondu des listes (catalogue des séances, onglet Routines, « Filtrer par routine »). Avec un format coché, un changement de résultat garde le fondu standard des filtres. Classe A (règle « Animation des listes » : seul un changement de filtre refait le fondu).

### Complément 3 — feuille Filtres de Planifier (31/12/2026)

Question : « Le catalogue des séances ouvert depuis Planifier a aussi une feuille Filtres avec une section Format. Faut-il y ajouter l'interrupteur ? » — Hermann : « Oui ».

Classe B. La ligne « Uniquement ces formats » est affichée dans toutes les feuilles Filtres des séances (catalogue, Routines, filtre par routine, Planifier), mêmes règle et comportements ; dans le résumé des filtres de Planifier, option active : un libellé « <format> seul » / « N formats seuls ». Complément 3 de D-731 **préparé, non appliqué** :

> D-731, complément 3 du 31/12/2026 (Hermann, « Oui ») : l'option existe aussi dans la feuille Filtres du catalogue des séances ouvert depuis Planifier.
