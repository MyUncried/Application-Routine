# Analyse de la navigation globale et concept proposé (29/11/2026)

Statut : **proposition, non décidée**. Aucune règle n'est créée par ce document (classe C : rien n'est promu en décision). Sources : page « Prototype MVP » de Figma (321 cadres, 277 liens de prototype), `DSF-NAVIGATION-CINQ-DESTINATIONS-2026-10-27.md`, chapitre 06 (navigation principale et couverture), `DSF-JOURNAL`, `DSF-AGENDA-PLANNING`, `DSF-PLAN`, `DSF-PROGRAMMES`, registre des décisions (ch. 07).

## 1. Écrans pris en compte / écartés

- **Pris en compte** : les écrans « de référence » de chaque destination (Catalogues : Mouvements / Séances / Programmes ; Calendrier : Journal / Agenda / Plan ; Suivi : Vue d'ensemble / Séances ; Profil), les écrans de création et d'édition, l'exécution, la synthèse de fin.
- **Écartés** : variantes d'état d'un même écran (filtres ouverts, sélection, vide, erreur), illustrations de comportement, essais, propositions et archives (board « Essai — carte d'exercice », page « Conception — Hors MVP »).

## 2. Constats (écrans vérifiés dans Figma)

1. **Les cinq destinations sont stables** : Catalogues, Calendrier, Suivi, Communauté (visible mais inactive), Profil. Segments Catalogues : Mouvements · Séances · Programmes. Calendrier : Journal · Agenda · Plan. Suivi : Vue d'ensemble · Séances.
2. **Dérive de vocabulaire** : l'onglet s'appelle « Calendrier » mais ses vues sont Journal / Agenda / Plan ; « Suivi » ouvre « Vue d'ensemble » et « Séances » (une seconde liste de séances, déjà présente dans Catalogues). RM-080 parle d'« ouvrir le Suivi » là où l'utilisateur peut attendre l'Agenda ou le Journal.
3. **Trois listes de séances** (Catalogues › Séances, Agenda, Suivi › Séances) sans règle écrite sur ce que chacune représente : modèle (réutilisable) / occurrence planifiée / séance réalisée. C'est la source principale de confusion.
4. **Boutons d'action flottants différents selon l'écran** (créer séance, créer programme, planifier) : bon principe, mais l'icône et le libellé ne disent pas toujours ce qui est créé.
5. **Liens de prototype incohérents** (à corriger dans Figma, sans effet sur les règles) : icônes de navigation de nombreux écrans toutes reliées à « Catalogue des séances — Liste » ; écrans « Ma bibliothèque » reliés à « Ajouter un exercice » ; AMRAP « Choix des mouvements » relié à « Profil — Préférences » ; fin de séance sans lien explicite vers sa destination (Agenda ou Journal).
6. **Communauté** : destination visible sans écran, alors que comptes distants, synchronisation, groupes et communautés sont en développement ; la liste « Hors périmètre du MVP » (PRODUCT.md, ch. 05) est obsolète.
7. **Bibliothèques** (import, mouvements) : accessibles sous Profil selon la décision existante, mais sans point d'entrée depuis la création d'un mouvement ou d'une séance, là où le besoin se présente.

## 3. Parcours : état actuel et écarts

| Parcours | Chemin actuel | Écart |
|---|---|---|
| Importer une bibliothèque de mouvements | Profil › Bibliothèques › Importer | Pas d'entrée depuis Catalogues › Mouvements (état vide) |
| Créer un mouvement | Catalogues › Mouvements › créer | Retour : retombe sur la liste, sans ouvrir la fiche créée |
| Créer / modifier une séance | Catalogues › Séances › bouton flottant › Créer (exercice / circuit / cycle) › Composition | Sortie de composition : destination non définie (liste ou fiche ?) |
| Créer / modifier un programme | Catalogues › Programmes › bouton flottant | Liens de prototype PROG 7→6→11→12 à relire ; programmes facultatifs (D-332) |
| Planifier une routine | Calendrier › Agenda/Plan › bouton flottant ; ou séance › Planifier | Deux entrées, deux écrans de choix (séance / programme) |
| Lancer une routine ou une séance | Agenda (bouton lecture) ; fiche séance ; Avant la séance → Exécution | Le même départ existe à 3 endroits : sans règle de retour |
| Fin de séance | Synthèse → Enregistrer | Pas de destination définie après Enregistrer |
| Visualiser les résultats | Suivi › Vue d'ensemble ; Journal ; Suivi › Séances | Résultat d'une séance accessible par trois chemins différents |

## 4. Concept proposé

**Principe** : une destination = une question de l'utilisateur.

| Destination | Question | Contenu |
|---|---|---|
| Catalogues | « Qu'est-ce que je peux faire ? » | Modèles : Mouvements · Séances · Programmes (+ import de bibliothèque) |
| Calendrier | « Qu'est-ce que je fais, quand ? » | Journal (passé/jour) · Agenda (à venir) · Plan (grille) — occurrences planifiées et réalisées |
| Suivi | « Où j'en suis ? » | Vue d'ensemble (indicateurs) uniquement ; le détail d'une séance réalisée s'ouvre depuis Journal/Agenda |
| Communauté | « Avec qui ? » | Activée avec les comptes distants ; reste visible grisée d'ici là |
| Profil | « Mes réglages » | Préférences, bibliothèques (gestion), compte |

Règles de navigation proposées :

1. **Un seul point de vérité par objet** : le modèle vit dans Catalogues, l'occurrence dans Calendrier, le résultat s'ouvre depuis l'occurrence. Suivi › Séances est retiré ou devient un simple filtre du Journal (à arbitrer).
2. **Lancer** : toujours « Avant la séance » → Exécution → Fin ; à la fin, retour à l'écran d'origine du lancement (Agenda si lancé depuis l'Agenda, fiche si lancé depuis le catalogue), avec l'occurrence marquée réalisée.
3. **Créer** : bouton flottant contextuel au segment actif, libellé explicite ; à l'enregistrement, ouverture de l'objet créé (fiche), pas retour à la liste.
4. **Planifier** : une seule feuille « Sélectionner une séance / un programme », accessible depuis Calendrier et depuis la fiche d'une séance ou d'un programme.
5. **Import** : entrée depuis l'état vide de Catalogues › Mouvements et gestion sous Profil › Bibliothèques.
6. **Barre d'onglets** : réaffichée partout sauf pendant l'exécution, la composition et la fin de séance (écrans plein cadre avec Retour ou Fermer).
7. **Retour d'un onglet** : l'onglet mémorise son dernier segment pendant la session ; Catalogues s'ouvre sur Séances après relance (décision existante).

## 5. Points à trancher par Hermann (À CLARIFIER)

- A. Suivi › Séances : supprimer, ou le garder comme filtre du Journal ?
- B. Nom de l'onglet « Calendrier » : le conserver, ou « Agenda » (une vue du même nom existe) ?
- C. Destination après Enregistrer en fin de séance (origine du lancement, ou Journal du jour).
- D. Destination après création d'une séance / d'un programme (fiche, ou liste).
- E. Communauté : tant qu'elle n'a pas d'écran, rester visible grisée (décision actuelle) ?

## 6. Suites possibles (non lancées)

Corriger les liens de prototype listés au point 5 des constats ; mettre à jour la liste « Hors périmètre du MVP » ; formaliser les décisions A à E au registre (ch. 07) et propager aux contrats d'écran.
