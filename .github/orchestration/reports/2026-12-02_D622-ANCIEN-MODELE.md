# D-622 sur l'ancien modèle (circuits porteurs) — point de départ du lot « Format objet » (02/12/2026)

## Identifiant et objectif
Réponses de Hermann du 02/12/2026 à r32-carte v2 (n° 244) : entrée et sortie d'un format selon D-622 (validée le 01/12), pour tous les formats. Puis préambule du lot « Format objet » : ne plus reconnaître les circuits « À la suite » ; la logique D-622 sert de point de départ, rebranchée ensuite sur le Format conteneur.

## Branche et commit de départ
`fix/recette-39-format-entree-sortie` depuis `recette/agenda-axe-20261124` @ `d9df7a9b8`. Un sous-agent ; intégration dans la session principale.

## Modifications réalisées (circuits porteurs seulement)
- `carrierMembership.ts` : `leaveFormat(exercise)` (sortie D-622 (2) : format retiré, tous les autres paramètres gardés, vides « à compléter ») ; `enterCarrier` Death by : incrément repris seulement s'il est ≥ 1, sinon absent (plus de 1 par défaut). Départ : règle existante de reprise d'une cible commune (§6.1).
- `layoutOperations.ts` `settleLayoutCircuitMembership` : entrée → `enterCarrier` (pas de masquage D-604 des valeurs libres, pas d'orange) ; sortie vers un emplacement non porteur → `leaveFormat`, sans choix ; porteur → porteur : règle d'entrée seule ; dernier exercice sorti : format vide supprimé (`pruneEmpty`).
- Retirés : `exitCarrier`, `exitNeedsChoice`, `CarrierExitChoice`, statut `FORMAT_EXIT_CHOICE` et son dialogue (`layoutMoves.ts`, `CompositionScreen.tsx`).
- Incrément absent : « — » rouge et ✓ grisé dans la modale (`ExecutionParametersSheet`), « Paramètres à compléter » sur la carte (`compositionPresentation`), cellule rouge sur la page du format (`formatReedit`).
- Inchangés : départs rapides (D-604), recopie orange en circuit alterné, règle EMOM « À la suite » (point 18). Aucune reconnaissance des circuits « À la suite » (abandonnée : remplacée par le Format objet).

## Classe documentaire
Classe A : le code rejoint D-622 (registre ch. 07, Formats §6 et §13), fusionnée depuis `origin/main` juste après ce commit.

## Preuves et tests
- `npx tsc --noEmit` : sans erreur.
- `npx jest src/domain/sessions src/features/sessions src/features/activities` : 3 930 réussis, 6 échecs déjà présents avant (mêmes tests). Tests mis à jour avec anciennes attentes en commentaire daté ; nouveaux tests D-622 (sortie AMRAP, For time, buy-out, Death by ; entrée sans orange ; incrément absent ; dernier exercice sorti).

## À CLARIFIER
1. Un exercice entré puis sorti d'un porteur garde ses paramètres dans le format (« tous ses paramètres ») ; il ne retrouve plus les valeurs libres masquées à l'entrée (D-604).
2. Intervalle propre d'un Death by alterné : repli sur 60 s si absent (non traité par D-622).

## À vérifier sur iPhone
Sortie d'un format sans dialogue ; Death by sans incrément : « — » rouge, ✓ grisé, carte « Paramètres à compléter ».

## Commit final et état Git
Renseignés dans le message de livraison.
