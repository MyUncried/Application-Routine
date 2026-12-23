# Carte des dates du programme — suivi de la douleur et date de fin (20/12/2026)

Source normative : `docs/programmes-paliers-reconciliation-20261210` @ `34956eeff`, registre ch. 07, D-633, points « Suivi de la douleur » et « Date de fin libre ou fixe ». Figma : PROG 13i (14870:27072), consulté en lecture seule.

## Inventaire (établi avant le code)

### PRESERVE
- Carte de création et modale des dates : un seul rendu partagé, celui de `ProgramSheetScreen`. Aucun nouveau composant ni nouvelle modale.
- Règles de fin libre / fin fixe (`draft.endFixed`) : rien ne change dans `phaseMutations`, `settingForNewStart`, `changePeriodMode`, la compensation ou l'enregistrement.
- Indisponibilité de la fin fixe quand des repos insérés reportent la fin. Le message est conservé.
- Objectif date : fin fixe imposée (`endFixed: true`), non modifiable.
- Consentement (D-551) : `togglePain`, `PainConsentDialog` et l'accord, valable pour toute l'application, sont inchangés.
- Toucher la date de fin l'ouvre au calendrier (ligne verrouillée quand les phases calculent la fin).
- Cadenas de l'écran du programme (`LockGlyph`, à droite de « Fin », affiché seulement en fin fixe) et libellé « Fin » de la zone de contexte.
- Phrase de synthèse : texte actuel et ouverture de la carte de structure par ses valeurs actuelles.

### CHANGE
1. Écran du programme : la ligne « Suivi de la douleur » (et ses séparateurs) est retirée sous la phrase ; le plan remonte.
2. Carte de création et modale des dates : une ligne « Suivi de la douleur » (interrupteur `Switch`, comme « Structuré par phases ») est ajoutée juste avant « Thème de couleurs ». Elle utilise `togglePain`.
3. Phrase de synthèse : si le suivi est activé, elle se termine par « , avec suivi de la douleur. ». La valeur est en bleu et ouvre la modale des dates.
4. Ligne « Fin » de la carte, dans ses trois variantes (formats à phases, Objectif date, Libre / modale) : elle devient « Date de fin ». Devant la date, un cadenas bleu touchable (symbole iOS `lock.open` / `lock`) bascule entre fin libre et fin fixe. Libellés d'accessibilité : « Date de fin libre » / « Date de fin fixe ».
   - Objectif date, ou fin fixe indisponible : le cadenas est grisé et non touchable.
   - La ligne « Date de fin fixe » (interrupteur) est supprimée.

### FORBIDDEN
- Toute autre ligne, tout autre ordre de lignes, tout autre texte.
- Toute nouvelle règle de gestion.
- Modifier le cadenas ou le libellé de l'écran du programme.
- Toute migration de données.

## Interprétations (classe C, signalées)
- C1 : en fin fixe indisponible (repos insérés), le cadenas est grisé et non touchable, avec le message existant sous la ligne. C'est la traduction directe de l'interrupteur désactivé actuel.
- C2 : « Même symbole que sur l'écran du programme ». La carte utilise les symboles iOS demandés (`lock.open` / `lock`). Le cadenas de l'écran du programme est aujourd'hui un glyphe dessiné (`LockGlyph`) ; il n'est pas modifié, puisque ce n'est pas demandé explicitement. Sur Android, le repli est un glyphe dessiné, ouvert ou fermé.
- C3 : position de « avec suivi de la douleur » : juste avant le point final de la phrase (« …, sans repos programmé, avec suivi de la douleur. »).

## Synchronisation code / documentation
- **Classe A.** Le code rejoint le registre ch. 07 (D-633, « Suivi de la douleur » et « Date de fin libre ou fixe »), à jour sur `docs/programmes-paliers-reconciliation-20261210` @ `34956eeff`.
- Formulations contraires restantes dans le contrat d'écran, ch. 13 (l. 6512 : « Date de fin fixe » (interrupteur) ; l. 6515 : « Suivi de la douleur : ligne pleine largeur »). Le patch d'annotation `ch13-carte-dates.patch` est **préparé, non appliqué**. `git apply --check` est OK sur un index temporaire de `34956eeff`.

## Vérification PRESERVE (tests)
- Règles de fin fixe : D-673 (nouveau début : la fin reste) et compensation / placement des repos, inchangées. Seul le contrôle des tests passe de l'interrupteur au cadenas.
- Consentement : suites existantes (Annuler / Autoriser / pas de seconde demande, titre de la fenêtre), exécutées depuis la modale des dates.
- Cadenas et libellé « Fin » de l'écran du programme : tests D-673 / annulation de la modale, inchangés.

## Correction de recette (20/12/2026) — fenêtre de consentement absente
Hermann : « Le message de consentement lors de l'activation du suivi de la douleur n'apparaît pas ».
- Cause : la modale des dates est une `Modal` native (`PlanningPopover`). La fenêtre de consentement (`PainConsentDialog`, autre `Modal` native) était rendue à la racine de l'écran : iOS ne la présente pas tant que la modale des dates est ouverte. Le défaut a été introduit par `d0355f654`, qui a déplacé l'interrupteur dans la modale. Jest ne présente pas les modales natives, d'où l'absence de détection.
- Correction : la fenêtre est rendue dans la modale des dates. Classe A (D-551, consentement inchangé).

## Décision du 20/12/2026 — C2 tranché
Hermann : « Réutilise le cadenas qu'il y a sur l'écran du programme ». Le cadenas de « Date de fin » de la carte est le `LockGlyph` de l'écran du programme : fermé pour une fin fixe, ouvert (anse relevée) pour une fin libre, gris quand il est non touchable. [Symboles iOS `lock.open` / `lock` — remplacés.] Le `LockGlyph` de l'écran est inchangé : les paramètres facultatifs `open` et `color` sont absents à cet endroit. Classe A (le registre D-633 demande déjà « Même symbole que sur l'écran du programme »). Aucune règle métier touchée ; le registre ne cite pas de symbole précis au-delà de « même symbole que sur l'écran du programme », ce qui est désormais respecté.
