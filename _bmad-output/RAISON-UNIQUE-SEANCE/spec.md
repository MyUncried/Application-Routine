# Raison unique d'une séance écourtée (D-733) — spec du lot

## Demande de Hermann (01/01/2027), texte intégral

> Écran de fin d'une séance partielle — une seule question de raison (Hermann, 01/01/2027, D-733). Classe B.
> Remplacer les questions « Pourquoi as-tu écourté <exercice> ? » répétées par exercice par une seule question : « Pourquoi as-tu écourté la séance ? », sans liste des exercices, quel que soit leur nombre. Mêmes pastilles (Pas le temps · Douleur · Fatigue · Trop difficile · Autre), choix unique, facultatif. La raison choisie est enregistrée sur chacun des exercices écourtés ou passés. La douleur par exercice reste portée par le suivi de la douleur (inchangé).
> PRESERVE : question d'état, commentaire, règles d'enregistrement.
> Pas de test de migration, pas de contrôle du rendu.

Précisions de Hermann du même jour (présentation) :

> Sur cet écran, remplace les pastille par des blocs rectangulaires, le logo et le texte associé

> Sur deux lignes

> Aussi, l'icône à gauche et le texte à sa droite sur deux lignes si besoin

## Réalisation

- `EndSessionScreen.tsx` : une seule question « Pourquoi as-tu écourté la séance ? » dès qu'il existe au moins un exercice écourté ou passé (`shortenedExercisesOf`, inchangé) ; aucune liste d'exercices. Choix unique, facultatif (un second appui retire le choix). À l'enregistrement, la raison est écrite sur chacun des exercices écourtés ou passés (`exerciseReasons`, même format de stockage : une entrée par exercice). Synthèse d'abandon : inchangée (cause d'arrêt obligatoire).
- `StopReasonTiles.tsx` (composant partagé de la cause d'arrêt, mêmes symboles et libellés) : variante `blocks` — blocs rectangulaires, trois puis deux, de même largeur ; symbole dans son cadre blanc à gauche, libellé à droite sur deux lignes au plus ; option `optional` (un second appui retire le choix). La variante par défaut (pastilles de l'écran d'arrêt) est inchangée.
- Libellé `shortenedQuestion` (fr/en) : chaîne fixe.

PRESERVE vérifié : question d'état (ressenti), commentaire, règles d'enregistrement (Enregistrer conditionné comme avant, raison facultative), suivi de la douleur par exercice (D-723), cause d'arrêt de la synthèse d'abandon.

Interprétation : la question unique s'applique partout où la question par exercice apparaissait (séance partielle, et séance terminée avec une série passée), conformément au registre D-733 (« Exercices écourtés ou passés d'une séance menée à terme : une seule question facultative »).

## Synchronisation code / documentation

| Comportement | Classe | Documents |
|---|---|---|
| Question unique, raison enregistrée sur chaque exercice écourté ou passé | B (demande explicite) ; registre D-733 déjà à jour sur `docs/programmes-paliers-reconciliation-20261210` (paragraphe « Écran de fin d'une séance arrêtée », même règle) → A pour le registre | Contrat d'écran CE-UI-08 (chapitre 13) **appliqué** : ordre de la synthèse, § « Raisons d'écourtement et effort » (texte précédent conservé entre crochets), mention « celles-ci restent sur les synthèses terminée et partielle » annotée. Registre : rien à préparer. |
| Blocs rectangulaires, deux lignes, icône à gauche | Présentation (Figma/rendu) | Contrat d'écran (même paragraphe) ; pas de ligne de cahier |
