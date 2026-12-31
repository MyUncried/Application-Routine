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
> 3. La ligne n'apparaît que si au moins un format est coché ; tout décocher désactive l'option.
> 4. Pastille Format, option active : « <format> seul » (un format), « N formats seuls » (plusieurs).
> 5. Total « N séances correspondantes » calculé avec l'option ; compteurs des puces inchangés.
> 6. Même option, état partagé, dans la section Format de la feuille Filtres (SessionFilterSheet) et dans les filtres de l'onglet Routines (JournalScreen, « N routines correspondantes »). Réinitialiser remet l'option à désactivé.
>
> PRESERVE : couleurs et ordre des puces, autres dimensions de filtre, tri, recherche.
> FORBIDDEN : modale supplémentaire.
>
> Recette iPhone : Libre + option → seules les séances sans aucun format ; Tabata + option → séances 100 % Tabata ; Tabata + Libre + option ; option puis tout décocher → option désactivée ; même chose depuis la feuille Filtres et l'onglet Routines. Pas de test de migration, pas de contrôle du rendu.

## Mise en œuvre

- Critère `onlyMovementFormats` des filtres des Séances (`SessionCatalogueFilters`), porté par le même état que les formats cochés (`movementFormats`) : menu Format, feuille Filtres et onglet Routines lisent et écrivent le même état.
- Règle pure `matchesMovementFormats(projection, formats, only)` : désactivé, au moins un mouvement dans un format coché (inchangé) ; activé, en plus, tous les mouvements dans un format coché. Libre = mouvement sans format (notion existante `FREE`).
- `withOnlyMovementFormats` n'active l'option qu'avec au moins un format coché ; `withSessionDimension(…, "formats", ∅)` la désactive (dernière puce décochée, « Effacer (N) », croix de la pastille). Feuille Filtres : décocher le dernier format la désactive ; Réinitialiser repart des filtres vides.
- Compteurs des puces Format : calculés sans l'option (`withoutOwnFormatOption`), comme avant. Les compteurs des autres dimensions appliquent le filtre Format en vigueur, option comprise (règle des facettes existante).
- Interrupteur : `Switch` de React Native (UISwitch natif iOS), couleurs et alignement communs des interrupteurs de l'application (`switchOffColors`, `switchNudge`), ligne entière touchable (`OnlyFormatsSwitchRow`, partagée par le menu et la feuille).
- Pastille : `formatPillLabel` — « Libre seul », « 2 formats seuls ».
- Filtre par routine de l'Agenda (`RoutineFilterSheet`) : non demandé, aucune ligne ajoutée.

## Synchronisation code / documentation

- **Classe B** : D-731 existe sur `docs/programmes-paliers-reconciliation-20261210` (absente de cette branche) ; elle couvre la demande. Complément ci-dessous **préparé, non appliqué** (interprétations à placer sous D-731) :

> D-731, complément du 31/12/2026 (interprétations de mise en œuvre) : une séance sans mouvement n'a aucun format et n'est jamais retenue par le filtre Format, option ou non. Onglet Routines : une routine est retenue quand l'une de ses séances est faite seulement des formats cochés (règle existante : une même séance de la routine porte tous les critères). Les compteurs des autres dimensions appliquent le filtre Format en vigueur, option comprise. Le filtre par routine de l'Agenda ne porte pas l'option.

- Aucun autre document dépendant modifié.

## À CLARIFIER

- Onglet Routines : « faite seulement des formats cochés » est appliqué séance par séance (une séance de la routine suffit). Si Hermann attend « toutes les séances de la routine », la règle est à changer (fonction `matchesJournalFilters`).
