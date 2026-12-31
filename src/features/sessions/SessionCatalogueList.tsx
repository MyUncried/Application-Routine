import * as Crypto from "expo-crypto";
import { memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Alert, StyleSheet, View, type ListRenderItemInfo, type ViewToken } from "react-native";
import { LayoutAnimationConfig } from "react-native-reanimated";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { spokenDurations } from "@/domain/activities/durationFormat";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { SheetMotionFlatList, SheetMotionProvider, SheetMotionView } from "@/features/activities/SheetMotion";
import { SwipeActionsRow, SwipeGestureRoot, type SwipeAction } from "@/features/activities/SwipeActionsRow";
import { PlanningServiceContext } from "@/features/planning/PlanningServiceContext";
import { DecisionDialog } from "@/features/sessions/DecisionDialog";
import { sessionFormatsLabel } from "@/features/sessions/SessionCard";
import type { PillRect } from "@/shared/ui/CatalogueDimensionFilters";
import type { MediaPreviewSource } from "@/features/activities/MediaPreview";
import { SessionCardPhotoMemoryContext, SessionCatalogueCard, sessionCardPhotoSources, sessionCatalogueCardAccessibilityLabel } from "@/features/sessions/SessionCatalogueCard";
import { formatCatalogueSessionDuration, type SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { useSessionService } from "@/features/sessions/SessionServiceContext";
import type { SessionLifecycleOutcome } from "@/domain/sessions/SessionRepository";
import { strings } from "@/shared/i18n";
import { TransientNotification } from "@/shared/ui/TransientNotification";
import { colors, layout, minTouchTarget, spacing, type } from "@/shared/ui/tokens";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";
import { FadeOnKeyChange, FadeText } from "@/shared/ui/Fade";
import { SearchMotionProvider, useSearchListMotion } from "@/shared/ui/searchListMotion";
import { traceLatency } from "@/shared/utils/latencyTrace";

/**
 * PRE-8 (epic E) — liste du segment Séances du Catalogue unifié : cartes uniques (E.2), 12 entre deux
 * cartes quelle que soit leur hauteur, marge 16 (spécification §4). Toucher une carte ouvre la
 * Composition existante (E.7) ; le chevron et Lecture interceptent leur propre toucher. [— remplacé
 * le 03/11/2026, voir ci-dessous]
 *
 * E.3 : le chevron du nom déploie la composition (état de l'écran, jamais persisté, conservé pendant
 * la session). Pour VoiceOver, la carte est un seul élément : le déploiement y est une action
 * d'accessibilité nommée et la composition déployée s'ajoute à son nom accessible.
 *
 * Recette iPhone n° 3 du 03/11/2026 (autres constats, Hermann : « toutes les séances, même celles
 * avec un seul exercice doivent avoir un chevron et une vue déployée. » ; « l'appui sur la photo ou
 * l'appui sur la zone déployée ouvre la séance en modification, l'appui sur le reste de la carte
 * (dont le chevron) déploie la séance. ») : toute Séance se déploie ; toucher le visuel ou la
 * composition déployée ouvre la Composition (même chemin qu'avant, `onOpenSession`) ; toucher le
 * reste de la carte déploie ou replie. Pour VoiceOver, l'activation de la carte déploie ou replie,
 * l'ouverture est une action nommée (« Modifier la séance »). Carte ouverte par le glissé : tout
 * toucher reste neutre.
 *
 * D-504 (Hermann, 06/11/2026 ; KODJO-Catalogues-cartes-modales-2026-11-06 §5) : photo → modification ;
 * Démarrer → exécution [« aucune Exécution livrée : Démarrer reste présent et indisponible, aucun `onStart`
 * transmis » — remplacé par PRE-10 (09/11/2026) : `onStart` ouvre l'écran d'Exécution quand `onStartSession`
 * est fourni ; D-506 « Démarrer reste désactivé tant que l'écran d'Exécution n'existe pas »] ; chevron et toute la zone centrale → déployer/replier ; zone
 * déployée → modification. Cibles distinctes ; carte ouverte par le glissé : tout toucher reste neutre.
 *
 * E.5 (spécification §5, CE-T03-01 révisé) : glissé sur toute la carte, repliée ou déployée, par le
 * mécanisme des Mouvements (`SwipeActionsRow`) ; bloc d'actions de 80, aligné en haut, jointif sur la
 * marge droite, carte arrêtée à 8 du bloc ; une seule carte ouverte à la fois. [Hauteur 80 — remplacée
 * le 06/11/2026 par D-504 : actions glissées hautes de 72 ; puis le 24/12/2026 par la hauteur de la carte.]
 * - Active : Planifier (présent, grisé : aucune planification), Dupliquer, Archiver.
 * - Archivée : Restaurer puis Supprimer.
 * - D-718 (Hermann, 27/12/2026) : « Confirmation : si l'archivage touche au moins une routine (de programme ou non), une confirmation
 *   native nomme chaque routine concernée et ce qui lui arrive (« terminée » ou « continue sans <séance> »), avec Confirmer /
 *   Abandonner. Abandonner : rien n'est archivé. Le snackbar « Séance archivée — Annuler » ne reste que si aucune routine n'est
 *   touchée. » Confirmer : la Séance est archivée, puis chaque routine sans autre séance active est terminée (`endRoutine`).
 *   [D-023 : routines associées supprimées après confirmation — remplacé le 26/12/2026 par D-718.]
 * - Archiver : immédiat (aucune Routine), snackbar « Séance archivée » avec Annuler ; Restaurer :
 *   « Séance restaurée » avec Annuler ; Supprimer : confirmation « Supprimer cette séance ? »
 *   (`2234:189`), sans annulation ensuite. Une action porte sur la Séance, jamais sur une ligne.
 * - Une double action ne crée rien : transitions contrôlées par le repository, duplication
 *   verrouillée tant qu'elle est en cours.
 */

const t = strings.screens.sessions;
const tCard = t.catalogueCard;

/** Nom accessible de `SessionCard` (sélection de la Planification). */
export function sessionCardAccessibilityLabel(projection: SessionCatalogueProjection): string {
  // Accessibilité (08/11/2026 au soir) : durées lues en toutes lettres, pas les primes.
  // D-601 (25/11/2026) : les trois lignes de la carte — nom, durée et formats, mouvements. [Avant : catégories, « N circuits ·
  // N exercices », durée et composition déployée — remplacé.]
  return spokenDurations([
    projection.name,
    formatCatalogueSessionDuration(projection.duration, projection.forTimeBound),
    sessionFormatsLabel(projection),
    projection.movementNames.join(", "),
    projection.status === "ARCHIVED" ? tCard.archivedAccessibility : null,
  ]
    .filter((part) => part !== null && part.length > 0)
    .join(", "));
}

type Notice = { readonly message: string; readonly undo: () => void };

const NO_IDS: ReadonlySet<string> = new Set();
const sessionKey = (projection: SessionCatalogueProjection) => projection.id;
/**
 * Liste virtualisée (Hermann, 27/12/2026) : de quoi remplir l'écran au premier rendu, puis deux écrans de part et d'autre de
 * l'écran visible. Pas de `getItemLayout` : la hauteur d'une carte dépend de son contenu.
 */
const INITIAL_CARDS = 10;
const WINDOW_SCREENS = 5;

/**
 * Constat de Hermann du 27/12/2026 (« Le contenu des écrans du catalogue des séances et des mouvements ne s'affichent pas en une fois,
 * je pensais que c'était réglé. ») — règle « Affichage en un temps » : vignettes des cartes rendues au premier affichage (`INITIAL_CARDS`),
 * que l'écran attend avant de montrer la liste (jamais places réservées grises puis photos). Les cartes suivantes chargent les leurs au
 * défilement, comme avant.
 */
export function firstScreenSessionPhotoSources(
  sessions: readonly SessionCatalogueProjection[],
  resolveUri: (uri: string) => string,
): readonly MediaPreviewSource[] {
  return sessions.slice(0, INITIAL_CARDS).flatMap((session) => sessionCardPhotoSources(session, resolveUri));
}

export function SessionCatalogueList({
  sessions,
  emptyMessage,
  resetToken = 0,
  contentKey = "",
  query = "",
  topInset,
  bottomInset = 0,
  onOpenSession,
  onStartSession,
  onPlanSession,
  onChanged,
  onEditSpecialties,
}: {
  /** D-723 (27/12/2026) : pastille Spécialité d'une carte — ouvre le menu des spécialités de la séance, ancré sous la pastille. */
  readonly onEditSpecialties?: (sessionId: string, rect: PillRect) => void;
  /** Planification : « Planifier » du glissé ouvre le formulaire, Séance préremplie ; absent, l'action reste grisée. */
  readonly onPlanSession?: (sessionId: string) => void;
  readonly sessions: readonly SessionCatalogueProjection[];
  /** Q-E6 : message de la liste sans résultat après filtrage ; `null` si la liste n'est pas vide. */
  readonly emptyMessage: string | null;
  /** Retour au premier plan : aucune carte ne reste ouverte (comme le Catalogue des Mouvements). */
  readonly resetToken?: number;
  /**
   * Filtres et recherche de la liste (signature). Un changement remplace toute la liste en fondu standard, sans effet d'entrée ni de
   * déplacement des cartes (Hermann, 27/12/2026 : « L'apparition des cartes n'est pas le standard attendu »). [Carte que le filtre fait
   * revenir : effet d'entrée propre — remplacé.]
   */
  readonly contentKey?: string;
  /**
   * Recherche affichée. Décision de Hermann du 28/12/2026 (« La liste se mets à jour sans fondu pendant la frappe, le cartes
   * disparaissent;, et les autres remontent ») : hors de `contentKey`, ses changements animent les cartes une par une
   * (`useSearchListMotion`). [Recherche dans `contentKey` — remplacé.]
   */
  readonly query?: string;
  /** Contre-recette n° 2 du 30/10 : réserve en tête de liste quand la liste défile sous la zone de contexte. */
  readonly topInset?: number;
  /** D-595 complément (Hermann, 24/11/2026, choix « Liste sous la barre ») : réserve sous la dernière carte quand la liste défile sous la barre de navigation. */
  readonly bottomInset?: number;
  readonly onOpenSession: (sessionId: string) => void;
  /** PRE-10 : Démarrer exécute la Séance (D-504, D-506) ; absent, Démarrer reste présent et indisponible. */
  readonly onStartSession?: (sessionId: string) => void;
  /** Relecture du Catalogue après une action. */
  readonly onChanged?: () => void;
}) {
  const sessionService = useSessionService();
  // D-718 : routines touchées par l'archivage ; sans service de planification (tests de la seule liste), archivage immédiat.
  const planning = useContext(PlanningServiceContext);
  // Marge du bas de l'écran (comme le Journal) ; sans fournisseur (tests de la seule liste) : aucune.
  const bottomSafeArea = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const reduceMotion = useReduceMotion();
  // Traces de latence (désactivées par défaut) : liste montée et rendue. Aucune suppression de règle de lint ici : elle ferait
  // renoncer le React Compiler à ce composant.
  useEffect(() => traceLatency("Séances : liste rendue"), []);
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<string | null>(null);
  const [actionFailed, setActionFailed] = useState(false);
  const duplicating = useRef(false);

  const [seenResetToken, setSeenResetToken] = useState(resetToken);
  if (seenResetToken !== resetToken) {
    setSeenResetToken(resetToken);
    setRevealedId(null);
  }

  // Règle « Performance des listes » (Hermann, 27/12/2026, règle 10 ; demande du même jour pour le Catalogue des Séances : « Je
  // souhaite rien perdre en particulier. ») : liste virtualisée. Ce qui doit survivre au démontage d'une carte par le défilement
  // vit ici, hors des cellules : carte ouverte (`revealedId`), photos illisibles, cartes réellement ajoutées, cartes visibles.
  // [`ScrollView` montant toutes les cartes — remplacé. Classe D : aucun comportement ne change.]
  //
  // Effet d'entrée : seulement pour une carte réellement ajoutée à la liste (filtre qui la fait revenir, duplication,
  // restauration), calculée par comparaison avec la liste précédente ; jamais pour une carte montée par le défilement — la
  // mémoire est effacée dès que la liste défile.
  const [shownSessions, setShownSessions] = useState(sessions);
  const [insertedIds, setInsertedIds] = useState<ReadonlySet<string>>(NO_IDS);
  const [shownContentKey, setShownContentKey] = useState(contentKey);
  if (shownContentKey !== contentKey) {
    setShownContentKey(contentKey);
    setShownSessions(sessions);
    setInsertedIds(NO_IDS);
  } else if (shownSessions !== sessions) {
    const previous = new Set(shownSessions.map(sessionKey));
    const inserted = sessions.filter((projection) => !previous.has(projection.id)).map(sessionKey);
    setShownSessions(sessions);
    setInsertedIds(inserted.length === 0 ? NO_IDS : new Set(inserted));
  }
  const settleInsertions = () => {
    if (insertedIds.size > 0) setInsertedIds(NO_IDS);
  };
  // Sortie animée des cartes visibles (une carte hors écran disparaît sans animation) : une carte démontée par le défilement ne
  // joue aucune sortie.
  const [visibleIds, setVisibleIds] = useState<ReadonlySet<string>>(NO_IDS);
  const onViewableItemsChanged = useCallback(({ viewableItems }: { readonly viewableItems: readonly ViewToken<SessionCatalogueProjection>[] }) => {
    setVisibleIds(new Set(viewableItems.map((token) => token.key)));
  }, []);
  // Photos définitivement illisibles : mémoire de la liste (une carte remontée ne les retente pas).
  const [unavailablePhotos, setUnavailablePhotos] = useState<ReadonlySet<string>>(NO_IDS);
  const markPhotoUnavailable = useCallback(
    (key: string) => setUnavailablePhotos((current) => (current.has(key) ? current : new Set([...current, key]))),
    [],
  );
  const photoMemory = useMemo(() => ({ unavailable: unavailablePhotos, markUnavailable: markPhotoUnavailable }), [unavailablePhotos, markPhotoUnavailable]);

  const run = useCallback(
    (action: () => Promise<SessionLifecycleOutcome | { readonly status: string }>, onDone: () => void) => {
      setRevealedId(null);
      setActionFailed(false);
      action().then(
        (outcome) => {
          if (outcome.status === "DONE" || outcome.status === "DUPLICATED") onDone();
          onChanged?.();
        },
        (error: unknown) => {
          console.error("L'action sur la séance a échoué.", error);
          setActionFailed(true);
          onChanged?.();
        },
      );
    },
    [onChanged],
  );

  const archiveNow = useCallback(
    (sessionId: string) =>
      run(
        () => sessionService.archiveSession(sessionId),
        () => setNotice({ message: tCard.archived, undo: () => run(() => sessionService.restoreSession(sessionId), () => undefined) }),
      ),
    [run, sessionService],
  );

  const archive = useCallback(
    (projection: SessionCatalogueProjection) => {
      const sessionId = projection.id;
      if (planning === null) {
        archiveNow(sessionId);
        return;
      }
      setRevealedId(null);
      setActionFailed(false);
      sessionService
        .listActiveSessions()
        .then((active) => planning.archiveImpact(sessionId, new Set(active.map((session) => session.id))))
        .then(
          (impact) => {
            if (impact.length === 0) {
              archiveNow(sessionId);
              return;
            }
            const texts = tCard.archiveConfirm;
            const lines = impact.map((routine) =>
              fillTemplate(routine.ends ? texts.routineEnds : texts.routineContinues, { routine: routine.name, name: projection.name }),
            );
            // Confirmation native (Alert iOS, comme le reste de l'application) ; Abandonner : rien n'est archivé.
            Alert.alert(fillTemplate(texts.title, { name: projection.name }), lines.join("\n"), [
              { text: texts.cancel, style: "cancel" },
              {
                text: texts.confirm,
                style: "destructive",
                onPress: () =>
                  run(
                    async () => {
                      const outcome = await sessionService.archiveSession(sessionId);
                      if (outcome.status === "DONE") for (const routine of impact) if (routine.ends) await planning.endRoutine(routine.routineId);
                      return outcome;
                    },
                    // Routine touchée : aucun snackbar d'annulation.
                    () => setNotice(null),
                  ),
              },
            ]);
          },
          (error: unknown) => {
            console.error("L'action sur la séance a échoué.", error);
            setActionFailed(true);
          },
        );
    },
    [archiveNow, planning, run, sessionService],
  );

  const restore = useCallback(
    (sessionId: string) =>
      run(
        () => sessionService.restoreSession(sessionId),
        () => setNotice({ message: tCard.restored, undo: () => run(() => sessionService.archiveSession(sessionId), () => undefined) }),
      ),
    [run, sessionService],
  );

  const duplicate = useCallback(
    (sessionId: string) => {
      if (duplicating.current) return;
      duplicating.current = true;
      run(
        () =>
          sessionService.duplicateSession(sessionId, () => Crypto.randomUUID()).finally(() => {
            duplicating.current = false;
          }),
        () => setNotice(null),
      );
    },
    [run, sessionService],
  );

  const confirmDelete = () => {
    const sessionId = deleteCandidate;
    setDeleteCandidate(null);
    if (sessionId === null) return;
    // Suppression définitive : confirmée, aucune annulation ensuite.
    run(() => sessionService.deleteArchivedSession(sessionId), () => setNotice(null));
  };

  // Règle « Performance des listes » (Hermann, 27/12/2026, règles 11 et 15) : une rangée mémoïsée par Séance, aux actions
  // stables (par identifiant) ; une seule racine de gestes pour la liste. Rendu, actions et gestes inchangés. [Actions et
  // fonctions recréées pour chaque carte à chaque rendu, racine de gestes par carte — remplacé. Classe D.]
  const reveal = useCallback((sessionId: string) => setRevealedId(sessionId), []);
  const hide = useCallback((sessionId: string) => setRevealedId((current) => (current === sessionId ? null : current)), []);
  const requestDelete = useCallback((sessionId: string) => {
    setRevealedId(null);
    setDeleteCandidate(sessionId);
  }, []);
  const plan = useMemo(
    () =>
      onPlanSession === undefined
        ? undefined
        : (sessionId: string) => {
            setRevealedId(null);
            onPlanSession(sessionId);
          },
    [onPlanSession],
  );

  const searchIds = useMemo(() => sessions.map(sessionKey), [sessions]);
  const searchMotion = useSearchListMotion({ query, contentKey, ids: searchIds });

  const renderItem = ({ item: projection }: ListRenderItemInfo<SessionCatalogueProjection>) => (
    <SessionCatalogueRow
      projection={projection}
      revealed={revealedId === projection.id}
      entering={insertedIds.has(projection.id)}
      exitAnimated={visibleIds.has(projection.id)}
      onReveal={reveal}
      onHide={hide}
      onOpenSession={onOpenSession}
      onStartSession={onStartSession}
      {...(onEditSpecialties !== undefined ? { onEditSpecialties } : {})}
      onPlan={plan}
      onDuplicate={duplicate}
      onArchive={archive}
      onRestore={restore}
      onRequestDelete={requestDelete}
    />
  );

  return (
    <View style={styles.container} testID="catalogue-session-list-frame">
      {actionFailed ? (
        <FadeText style={[styles.actionError, topInset !== undefined ? { marginTop: topInset } : null]} accessibilityLiveRegion="polite" testID="catalogue-session-action-error">
          {tCard.actionError}
        </FadeText>
      ) : null}
      {/* Recette iPhone du 27/12/2026 (Hermann : « c'est en fait l'effacement du contenu du catalogue des séances qu'on voit par
          derrière ») : en quittant le segment, la liste disparaît d'un coup, comme avant la virtualisation ; seules les cartes retirées
          pendant que la liste reste affichée (archivage, filtre…) jouent leur sortie. [Sortie des cartes visibles rejouée au démontage
          de toute la liste — remplacé.] */}
      <FadeOnKeyChange contentKey={contentKey} style={styles.container} testID="catalogue-session-list-fade">
      <SearchMotionProvider motion={searchMotion}>
      <LayoutAnimationConfig skipExiting>
      <SheetMotionProvider reduceMotion={reduceMotion}>
        <SessionCardPhotoMemoryContext.Provider value={photoMemory}>
        <SwipeGestureRoot style={styles.container}>
        <SheetMotionFlatList
          data={sessions}
          keyExtractor={sessionKey}
          renderItem={renderItem}
          initialNumToRender={INITIAL_CARDS}
          windowSize={WINDOW_SCREENS}
          onViewableItemsChanged={onViewableItemsChanged}
          onScroll={settleInsertions}
          contentContainerStyle={[styles.list, topInset !== undefined ? { paddingTop: spacing[4] + topInset } : null, bottomInset > 0 ? { paddingBottom: spacing[24] + bottomInset } : null]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            emptyMessage !== null ? (
              <FadeText style={styles.message} testID="catalogue-session-no-match">
                {emptyMessage}
              </FadeText>
            ) : null
          }
          testID="catalogue-session-list"
        />
        </SwipeGestureRoot>
        </SessionCardPhotoMemoryContext.Provider>
      </SheetMotionProvider>
      </LayoutAnimationConfig>
      </SearchMotionProvider>
      </FadeOnKeyChange>
      {/* Recette du 27/12/2026 (p, Hermann : « Le snackbar d'archivage et de restauration d'une séance s'affiche sur la barre de
          navigation, il doit s'afficher un peu au dessus ») : liste sous la barre — ancrage au-dessus d'elle, comme le Journal.
          [16 au-dessus du bas de la liste, sous la barre — remplacé.] */}
      <View pointerEvents="box-none" style={[styles.noticeAnchor, bottomInset > 0 ? { bottom: bottomInset + bottomSafeArea + spacing[16] } : null]}>
        <TransientNotification
          message={notice?.message ?? null}
          actionLabel={tCard.undo}
          onAction={() => {
            const undo = notice?.undo;
            setNotice(null);
            undo?.();
          }}
          onDismiss={() => setNotice(null)}
          testID="catalogue-session-notice"
        />
      </View>
      {deleteCandidate !== null ? (
        <DecisionDialog
          title={tCard.deleteConfirm.title}
          titleStyle={{ ...type.modalTitle, color: colors.dialogTitleText }}
          message={tCard.deleteConfirm.message}
          messageStyle={{ ...type.dialogMessage, color: colors.dialogMessageText, textAlign: "center" }}
          cancelLabel={tCard.deleteConfirm.cancel}
          cancelLabelStyle={{ ...type.dialogNeutralActionLabel, color: colors.dialogNeutralActionText }}
          confirmLabel={tCard.deleteConfirm.confirm}
          confirmLabelStyle={type.dialogDestructiveActionLabel}
          confirmBordered={false}
          onCancel={() => setDeleteCandidate(null)}
          onConfirm={confirmDelete}
          testIDPrefix="session-delete-confirm"
        />
      ) : null}
    </View>
  );
}

/** Carte du Catalogue des Séances et ses actions glissées (27/12/2026 : sortie de la liste, mémoïsée ; contenu inchangé). */
const SessionCatalogueRow = memo(function SessionCatalogueRow({
  projection,
  revealed,
  entering,
  exitAnimated,
  onReveal,
  onHide,
  onOpenSession,
  onStartSession,
  onEditSpecialties,
  onPlan,
  onDuplicate,
  onArchive,
  onRestore,
  onRequestDelete,
}: {
  readonly projection: SessionCatalogueProjection;
  readonly revealed: boolean;
  /** Liste virtualisée (27/12/2026) : effet d'entrée, seulement pour une carte réellement ajoutée (lu au montage). */
  readonly entering: boolean;
  /** Liste virtualisée (27/12/2026) : sortie animée, seulement pour une carte visible. */
  readonly exitAnimated: boolean;
  readonly onReveal: (sessionId: string) => void;
  readonly onHide: (sessionId: string) => void;
  readonly onOpenSession: (sessionId: string) => void;
  readonly onStartSession?: (sessionId: string) => void;
  readonly onEditSpecialties?: (sessionId: string, rect: PillRect) => void;
  readonly onPlan?: (sessionId: string) => void;
  readonly onDuplicate: (sessionId: string) => void;
  readonly onArchive: (projection: SessionCatalogueProjection) => void;
  readonly onRestore: (sessionId: string) => void;
  readonly onRequestDelete: (sessionId: string) => void;
}) {
  const actions: readonly SwipeAction[] =
    projection.status === "ARCHIVED"
      ? [
          { key: "restore", label: tCard.actions.restore, backgroundColor: colors.selection, onPress: () => onRestore(projection.id) },
          { key: "delete", label: tCard.actions.delete, backgroundColor: colors.danger, onPress: () => onRequestDelete(projection.id) },
        ]
      : [
          // Planification livrée (CE-UI-05 : « Planifier du Catalogue avec contenu prérempli ») ; sans `onPlanSession`,
          // présent et grisé comme avant.
          onPlan !== undefined
            ? { key: "plan", label: tCard.actions.plan, backgroundColor: colors.selection, onPress: () => onPlan(projection.id) }
            : { key: "plan", label: tCard.actions.plan, backgroundColor: colors.selection, disabled: true, onPress: () => undefined },
          { key: "duplicate", label: tCard.actions.duplicate, backgroundColor: colors.movementLevelAction, onPress: () => onDuplicate(projection.id) },
          { key: "archive", label: tCard.actions.archive, backgroundColor: colors.movementArchiveAction, onPress: () => onArchive(projection) },
        ];
  // Carte ouverte par le glissé : appui neutre, comme le reste de la carte (`SwipeActionsRow`).
  const open = () => {
    if (!revealed) onOpenSession(projection.id);
  };
  return (
    <SheetMotionView
      bleed={layout.screenGutter}
      searchMotion
      enter={entering}
      exit={exitAnimated ? "reveal" : "none"}
      style={styles.item}
      testID={`catalogue-session-item-${projection.id}`}
    >
      <SwipeActionsRow
        actions={actions}
        revealed={revealed}
        onReveal={() => onReveal(projection.id)}
        onHide={() => onHide(projection.id)}
        // D-602 (Hermann, 25/11/2026) : toucher la carte (hors Démarrer) ouvre la composition en modale ; plus de
        // synthèse dépliée dans la liste. [Toucher → déployer / replier, chevron — remplacé.]
        onPress={open}
        accessibilityLabel={sessionCatalogueCardAccessibilityLabel(projection)}
        accessibilityHint={t.card.openAccessibilityLabel}
        // Actions de la hauteur de la carte, qui varie avec son contenu (24/12/2026). [72 fixe — remplacé.]
        // Recette du 26/11/2026 (après-midi) : règle unique du glisser-pour-options (`Pan` natif, `@/shared/gestures`).
        nativeGesture
        // D-726 (Hermann, 29/12/2026) : animation d'appui des cartes de catalogue (`useCardPress`, partagée).
        pressFeedback
        testID={`session-card-${projection.id}-swipe`}
      >
        <SessionCatalogueCard
          projection={projection}
          onOpen={open}
          {...(onStartSession !== undefined && projection.status !== "ARCHIVED" ? { onStart: () => onStartSession(projection.id) } : {})}
          {...(onEditSpecialties !== undefined ? { onEditSpecialties: (rect: PillRect) => onEditSpecialties(projection.id, rect) } : {})}
        />
      </SwipeActionsRow>
    </SheetMotionView>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  actionError: {
    ...type.supporting,
    color: colors.danger,
    marginHorizontal: layout.screenGutter,
    marginBottom: spacing[8],
  },
  list: {
    paddingHorizontal: layout.screenGutter,
    paddingTop: spacing[4],
    paddingBottom: spacing[24],
  },
  // Spécification §4 : 14 entre deux cartes, quelle que soit leur hauteur (Hermann, 31/12/2026 : +2). [12 — remplacé.]
  item: {
    paddingBottom: spacing[12] + 2,
  },
  message: {
    ...type.body,
    color: colors.textSecondary,
    textAlign: "center",
    paddingVertical: spacing[24],
  },
  noticeAnchor: {
    position: "absolute",
    left: layout.screenGutter,
    right: layout.screenGutter,
    bottom: spacing[16],
    height: minTouchTarget,
  },
});
