# Modélisation d'un programme reçu en texte libre et modélisation automatique — étude

- **Mission** : MODELISATION-AUTOMATIQUE-PROGRAMME (investigation, aucun code).
- **Départ** : `claude/eager-heisenberg-8kihax`, `a8f26feb5e06899daf72fdf7cc95ed5a748353a3` (identique à `main`).
- **Demande de Hermann** : (1) un programme de rééducation reçu par messagerie est-il traduisible en séances et en programme KODJO ? (2) KODJO peut-il avoir une fonction de modélisation automatique de séance et de programme ?
- **Périmètre traité** : lecture ciblée du code et des spécifications ; traduction proposée dans la conversation. Le texte source contient des données de santé : il n'est **pas** reproduit ici.

## Constats

| Besoin du texte | État dans KODJO | Preuve |
| --- | --- | --- |
| Séries, durée ou répétitions, « à l'échec », pauses, côtés, charge en kg | Codé | `ExecutionParameters.ts`, `sideMode.ts`, `exerciseLoad.ts` |
| Tous les jours ; jours fixes de la semaine | Codé | `Routine.ts` (`RoutineRepetition`) |
| Programme daté, regroupant des routines ; douleur | Codé ; date de fin obligatoire | `Program.ts` (`END_REQUIRED`) |
| Fréquence en fourchette (« 1 à 3 fois par semaine ») | Non modélisable : jours fixes | `Routine.ts` |
| Dosage en fourchette (« 1 à 3 min ») | Non modélisable : une valeur par série | `SeriesTarget` |
| Exercice sur un côté précis | Partiel : `UNILATERAL` ne dit pas lequel (à écrire dans le nom ou les consignes) | `sideMode.ts` |
| Étapes et niveaux de progression | Conçu, non codé (phases, paliers) | D-628 à D-635, D-668 à D-672 |
| Mesures articulaires, gonflement | Absent | aucune entité trouvée |
| Import d'une séance ou d'un programme | Absent ; seul un import de Mouvements en JSON existe (recette) | `KODJO-Import-catalogue-admin-vers-mobile-2026-11-07.md` |
| Génération assistée par IA | Envisagée en V4, sans spécification | chapitre 05, « Intelligence artificielle » |

## Proposition (non arbitrée, classe C)

1. L'IA transforme le texte en brouillon structuré ; chaque valeur est marquée « lue », « déduite » ou « manquante ».
2. Le domaine existant valide le brouillon (bornes, champs obligatoires) ; les noms sont rapprochés du catalogue, sans rattachement automatique (règle R02).
3. L'utilisateur complète et valide ; rien n'est créé avant.
4. Lot 1 : import d'un fichier structuré, sans IA dans l'application. Lot 2 : texte collé et IA appelée depuis le serveur (jamais de clé dans l'application).

### Complément du 25/12/2026 — versions successives d'un même texte

Le professionnel renvoie le même texte complet à chaque séance, avec quelques lignes changées (niveau fixé, exercice ajouté, mesure du jour). L'import devrait donc comparer le nouveau texte au programme déjà créé et proposer les seules différences, au lieu de recréer un programme. Proposition non arbitrée (classe C).

## Hypothèses non démontrées

- Lecture des abréviations du professionnel : à confirmer par lui.
- Qualité d'extraction, coût et délai de l'IA : non mesurés.

## À CLARIFIER par Hermann

- Avancer cette fonction avant la V4 ?
- Transcrire seulement un programme fourni, ou aussi en inventer un ? La seconde option relève d'un conseil de santé et demande un examen réglementaire.
- Consentement et traitement des données de santé envoyées à un service d'IA.

## Clôture

- Modifications applicatives et spécifications : aucune. Classe documentaire : C, aucune règle créée.
- Tests : aucun applicable (aucun code). Vérification sur appareil : aucune.
- Fichier modifié : ce rapport seul. Commit final : celui qui contient ce fichier (`git log -1 -- <ce fichier>`).
- État Git : communiqué dans la conversation après l'envoi.
