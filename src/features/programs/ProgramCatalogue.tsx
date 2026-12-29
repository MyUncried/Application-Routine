import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { programPhase, type ProgramStatus } from "@/domain/programs/Program";
import { SwipeActionsRow, type SwipeAction } from "@/features/activities/SwipeActionsRow";
import { DecisionDialog } from "@/features/sessions/DecisionDialog";
import { strings } from "@/shared/i18n";
import { CONTEXT_LINE_SELECTED, CONTEXT_SEPARATOR, CONTEXT_SEPARATOR_GAP, CONTEXT_TEXT_COLOR } from "@/shared/ui/catalogueContext";
import { CommandCircle } from "@/shared/ui/CatalogueCommands";
import { CatalogueContextZone } from "@/shared/ui/CatalogueContextZone";
import { SwipeScrollLockContext } from "@/shared/ui/swipeScrollLock";
import { colors, layout, minTouchTarget, spacing, type } from "@/shared/ui/tokens";

import type { ProgramCopyDraft } from "@/domain/programs/programCopy";

import { PainTrackingSymbol } from "./PainTrackingSymbol";
import { ProgramCardFrieze } from "./ProgramCardFrieze";
import { ProgramCatalogueCard } from "./ProgramCatalogueCard";
import { ProgramCopySheet, type ProgramCopySource } from "./ProgramCopySheet";
import { formatName, useProfileSilhouetteState } from "./ProgramNewScreen";
import { cardStatusLine, catalogueCardLabel, type ProgramCounts } from "./programPresentation";
import type { ProgramDeletionMode, ProgramDeletionPlan, ProgramService, ProgramSummary } from "./ProgramService";
import { FadeText } from "@/shared/ui/Fade";
import { SearchMotionItem, SearchMotionProvider, useSearchListMotion } from "@/shared/ui/searchListMotion";

/**
 * Catalogue des programmes (CE-PROG-01, CE-PROG-03 ; D-544 à D-547 ; Figma « PROG — 7 » `12848:47040`, « PROG — 7b »
 * `12863:490`, « PROG — 7c » `12872:610`, « PROG — 8 » `12848:47330`). Même présentation que les catalogues des mouvements et
 * des séances : zone de contexte commune (`CatalogueContextZone`), actions glissées du catalogue des séances
 * (`SwipeActionsRow`), confirmation `DecisionDialog` (variante « Titre, message et action secondaire »).
 */

const t = strings.programs.catalogue;
/** Figma « PROG — 7 » : textes secondaires de la carte. */
const CARD_MUTED = "#9499A8";
/** Figma « PROG — 7 » : carte 370 × 90, rayon 8. */
/** D-545 : bouton radio « DSF / Controls / Radio » (`5544:4736`, `5544:4739`), 20 × 20, comme les cartes du catalogue des mouvements. */
export const PROGRAM_RADIO_SIZE = 20;
/** Figma « PROG — 7b » : trois actions de 90 de large sur la hauteur de la carte. */
const PROGRAM_ACTION_WIDTH = 90;
const LABEL_LINE = 17;
const VERTICAL_SLOP = Math.max(0, (minTouchTarget - LABEL_LINE) / 2);

/** Ligne 1 de la zone de contexte : « Actifs N · Terminés N », filtre à sélection unique (D-545). */
export function ProgramStatusToggle({
  value,
  onChange,
  counts,
}: {
  readonly value: ProgramStatus;
  readonly onChange: (value: ProgramStatus) => void;
  /** `null` : liste pas encore chargée (aucun nombre). */
  readonly counts: ProgramCounts | null;
}) {
  const options: readonly { readonly value: ProgramStatus; readonly label: string }[] = [
    { value: "ACTIVE", label: t.active },
    { value: "TERMINATED", label: t.finished },
  ];
  return (
    <View style={styles.toggleRow} accessibilityRole="radiogroup" testID="program-status">
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <View key={option.value} style={styles.toggleGroup}>
            {index > 0 ? (
              <Text style={styles.toggleSeparator} accessible={false} importantForAccessibility="no">
                {CONTEXT_SEPARATOR}
              </Text>
            ) : null}
            <Pressable
              onPress={() => onChange(option.value)}
              accessibilityRole="radio"
              accessibilityLabel={counts === null ? option.label : `${option.label} ${counts[option.value]}`}
              accessibilityState={{ selected }}
              accessibilityHint={t.filterSelectHint}
              hitSlop={{ top: VERTICAL_SLOP, bottom: VERTICAL_SLOP }}
              style={styles.toggleOption}
              testID={`program-status-${option.value}`}
            >
              <Text style={[styles.toggleLabel, selected ? styles.toggleLabelSelected : null]}>{option.label}</Text>
              {counts !== null ? (
                <Text style={styles.toggleCount} testID={`program-status-${option.value}-count`}>
                  {String(counts[option.value])}
                </Text>
              ) : null}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

/**
 * Zone de contexte du segment Programmes : ligne 1 statut, ligne 2 Rechercher, Filtre, Tri. [Créer — retiré le 24/11/2026
 * (UI-FAB-01, D-558) : bouton flottant « Créer » du catalogue.]
 * [À CLARIFIER : aucun critère de filtre ni de tri n'est défini pour les programmes — Filtre et Tri sont affichés inactifs.]
 */
export function ProgramContext({
  status,
  onChangeStatus,
  counts,
  query,
  onChangeQuery,
  widenSearch = false,
  viewToggle,
}: {
  /** D-721 (Figma PROG 7f) : bascule « Liste | Carrousel » à droite de la ligne 1 ; absent : inchangé (« Rattacher un programme »). */
  readonly viewToggle?: ReactNode;
  readonly status: ProgramStatus;
  readonly onChangeStatus: (status: ProgramStatus) => void;
  readonly counts: ProgramCounts | null;
  readonly query: string;
  readonly onChangeQuery: (query: string) => void;
  /** UI-FAB-01 : champ Rechercher élargi (catalogue des programmes) ; absent : inchangé (D-545, « Rattacher un programme »). */
  readonly widenSearch?: boolean;
}) {
  return (
    <CatalogueContextZone
      summary={<ProgramStatusToggle value={status} onChange={onChangeStatus} counts={counts} />}
      results={null}
      search={{
        value: query,
        onChangeText: onChangeQuery,
        placeholder: t.searchPlaceholder,
        accessibilityLabel: t.searchAccessibility,
        clearLabel: t.searchClear,
        testID: "program-catalogue-search",
      }}
      filter={<CommandCircle label={t.filter} icon="filter" disabled testID="program-filter-action" />}
      sortLabel={t.sort}
      widenSearch={widenSearch}
      {...(viewToggle !== undefined ? { summaryAccessory: viewToggle } : {})}
    />
  );
}

/**
 * Carte d'un programme (Figma « PROG — 7 ») : nom ; « période · statut » ; frise des phases (D-694, Hermann, 13/12/2026), à la place de
 * la ligne « N planifications · N séances » [retirée].
 * Hermann, 24/12/2026 : remplacée dans le catalogue par `ProgramCatalogueCard` (PROG 7f) ; reste celle de « Rattacher un programme » et de
 * « Partir d'un de mes programmes ».
 */
export function ProgramCard({
  summary,
  today,
  accessory,
}: {
  readonly summary: ProgramSummary;
  readonly today: string;
  /**
   * D-545 (« Rattacher un programme », Figma `13092:50055`) : bouton radio posé à droite de la carte, centré verticalement ; le
   * texte s'arrête avant lui. Absent : carte du catalogue inchangée.
   */
  readonly accessory?: ReactNode;
}) {
  return (
    <View style={[styles.card, accessory !== undefined ? styles.cardWithAccessory : null]} testID={`program-card-${summary.program.id}`}>
      {accessory !== undefined ? <View style={styles.cardAccessory} pointerEvents="none">{accessory}</View> : null}
      {/* Hermann, 20/12/2026 : symbole du suivi de la douleur juste après le nom (Figma PROG 7, 22, à 6). */}
      <View style={styles.cardNameRow} testID={`program-card-${summary.program.id}-name-row`}>
        <Text style={[styles.cardName, styles.cardNameText]} numberOfLines={1} testID={`program-card-${summary.program.id}-name`}>
          {summary.program.name}
        </Text>
        {summary.program.painTracking ? <PainTrackingSymbol size={22} announced testID={`program-card-${summary.program.id}-pain`} /> : null}
      </View>
      <Text style={styles.cardLine} numberOfLines={1} testID={`program-card-${summary.program.id}-status`}>
        {cardStatusLine(summary.program, today)}
      </Text>
      {summary.phases.length === 0 ? null : (
        <ProgramCardFrieze programId={summary.program.id} phases={summary.phases} today={today} inProgress={programPhase(summary.program, today) === "IN_PROGRESS"} />
      )}
    </View>
  );
}

/**
 * D-546 et décisions de Hermann du 21/11/2026 — actions glissées, de gauche à droite : « Enregistrer comme modèle » (violet,
 * grisé et inactif : le modèle de programme n'existe pas encore), « Dupliquer » (gris), « Terminer » (rouge #D92D20).
 * Hermann, 13/12/2026 (« Terminer un programme », PROG 7b) : « Terminer » au lieu de « Supprimer », comme pour les routines (même
 * rouge que l'action « Terminer » du Journal). [« Supprimer » — remplacé.]
 */
export function programSwipeActions(handlers: { readonly onDuplicate: () => void; readonly onDelete: () => void }): readonly SwipeAction[] {
  return [
    { key: "template", label: t.saveAsTemplate, backgroundColor: colors.selection, disabled: true, onPress: () => undefined },
    { key: "duplicate", label: t.duplicate, backgroundColor: colors.movementLevelAction, onPress: handlers.onDuplicate },
    { key: "delete", label: t.finish, backgroundColor: colors.danger, onPress: handlers.onDelete },
  ];
}

type DeleteCandidate = { readonly summary: ProgramSummary; readonly plan: ProgramDeletionPlan };

/**
 * Corps du segment Programmes : liste (ou état vide), copie et fin d'un programme.
 * D-696 (Hermann, 13/12/2026) : « Dupliquer » ouvre la feuille « Dupliquer le programme » (`ProgramCopySheet`), au-dessus du catalogue ;
 * la coche enregistre la copie (`ProgramService.duplicateProgram`). [« Dupliquer » ouvrait la modale du programme sur une copie sans
 * dates ni routines (`onDuplicate`, route `program-sheet` avec `duplicateOf`) — remplacé.]
 */
export function ProgramCatalogueBody({
  service,
  summaries,
  visible,
  query = "",
  contentKey = "",
  failed,
  today,
  topInset,
  bottomInset,
  onOpen,
  onChanged,
  onRetry,
}: {
  /**
   * Recherche affichée et clé du fondu d'ensemble (statut, vue). Décision de Hermann du 28/12/2026 (« La liste se mets à jour sans
   * fondu pendant la frappe, le cartes disparaissent;, et les autres remontent ») : pendant la frappe, les cartes retirées
   * disparaissent en fondu et les autres remontent (`useSearchListMotion`). Absents : aucune animation de recherche.
   */
  readonly query?: string;
  readonly contentKey?: string;
  readonly service: ProgramService;
  /** `null` : chargement en cours. */
  readonly summaries: readonly ProgramSummary[] | null;
  readonly visible: readonly ProgramSummary[];
  readonly failed: boolean;
  readonly today: string;
  readonly topInset: number;
  readonly bottomInset: number;
  readonly onOpen: (programId: string) => void;
  readonly onChanged: () => void;
  readonly onRetry: () => void;
}) {
  const [revealed, setRevealed] = useState<string | null>(null);
  const searchIds = useMemo(() => visible.map((summary) => summary.program.id), [visible]);
  const searchMotion = useSearchListMotion({ query, contentKey, ids: searchIds });
  // Relue avec la liste : la préférence peut changer pendant que le catalogue reste ouvert derrière le Profil.
  // Affichage en un temps (constat de Hermann du 27/12/2026) : les cartes attendent la silhouette (photo du format), en mémoire dès le
  // premier rendu quand le Profil est déjà lu. [Cartes avec la photo par défaut, puis celle de la silhouette — remplacé.]
  const { silhouette, loaded: silhouetteLoaded } = useProfileSilhouetteState(summaries);
  const [deleteCandidate, setDeleteCandidate] = useState<DeleteCandidate | null>(null);
  // D-696 : programme copié (feuille ouverte), enregistrement en cours, échec affiché dans la feuille.
  const [copySource, setCopySource] = useState<ProgramCopySource | null>(null);
  const [copySaving, setCopySaving] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const askCopy = (programId: string) => {
    setRevealed(null);
    setActionFailed(false);
    setCopyFailed(false);
    Promise.all([service.getProgram(programId), service.calendarVersions(programId)]).then(
      ([program, versions]) => {
        if (program !== null) setCopySource({ program, versions });
      },
      () => setActionFailed(true),
    );
  };
  const confirmCopy = (draft: ProgramCopyDraft) => {
    const source = copySource;
    if (source === null || copySaving) return;
    setCopySaving(true);
    setCopyFailed(false);
    service.duplicateProgram(source.program.id, draft).then(
      (result) => {
        setCopySaving(false);
        if (result.status === "SAVED" || result.status === "NOT_FOUND") {
          setCopySource(null);
          onChanged();
        } else setCopyFailed(true);
      },
      (error: unknown) => {
        console.error("Le programme n'a pas pu être dupliqué.", error);
        setCopySaving(false);
        setCopyFailed(true);
      },
    );
  };
  const [actionFailed, setActionFailed] = useState(false);
  const [swipeLocked, setSwipeLocked] = useState(false);
  const listRef = useRef<ScrollView>(null);
  // Recette du 23/11/2026 (p2-glisser, « La liste n'est pas figée pendant le geste ») : le verrou est posé tout de suite sur la
  // vue native, comme dans l'Agenda ; l'état de l'écran seul arrivait après la prise du geste par la liste.
  const lockList = useCallback((locked: boolean) => {
    try {
      listRef.current?.setNativeProps({ scrollEnabled: !locked });
    } catch {
      // Vue native indisponible (tests, démontage) : l'état de l'écran suffit.
    }
    setSwipeLocked(locked);
  }, []);
  const deleting = useRef(false);

  const askDelete = (summary: ProgramSummary) => {
    setRevealed(null);
    setActionFailed(false);
    service.deletionPlan(summary.program.id).then(
      (plan) => {
        if (plan !== null) setDeleteCandidate({ summary, plan });
      },
      () => setActionFailed(true),
    );
  };

  const remove = (mode: ProgramDeletionMode) => {
    const candidate = deleteCandidate;
    if (candidate === null || deleting.current) return;
    deleting.current = true;
    setDeleteCandidate(null);
    service.deleteProgram(candidate.summary.program.id, mode).then(
      () => {
        deleting.current = false;
        onChanged();
      },
      (error: unknown) => {
        console.error("Le programme n'a pas pu être supprimé.", error);
        deleting.current = false;
        setActionFailed(true);
        onChanged();
      },
    );
  };

  if (failed) {
    return (
      <View style={styles.centered}>
        <Text style={styles.message} testID="program-catalogue-error">
          {t.loadError}
        </Text>
        <Pressable onPress={onRetry} accessibilityRole="button" accessibilityLabel={t.retry} style={styles.retry}>
          <Text style={styles.retryLabel}>{t.retry}</Text>
        </Pressable>
      </View>
    );
  }
  if (summaries === null || !silhouetteLoaded) return null;
  if (summaries.length === 0) {
    return (
      <View style={[styles.centered, { paddingBottom: bottomInset }]}>
        <Text style={styles.emptyMessage} testID="program-catalogue-empty">
          {t.empty}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SwipeScrollLockContext.Provider value={lockList}>
        <ScrollView
          ref={listRef}
          scrollEnabled={!swipeLocked}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: topInset, paddingBottom: bottomInset + spacing[24] }}
          testID="program-catalogue-list"
        >
          {actionFailed ? (
            <FadeText style={styles.error} accessibilityLiveRegion="polite" testID="program-catalogue-action-error">
              {t.actionError}
            </FadeText>
          ) : null}
          {visible.length === 0 ? (
            <FadeText style={styles.message} testID="program-catalogue-no-match">
              {t.noMatch}
            </FadeText>
          ) : null}
          <SearchMotionProvider motion={searchMotion}>
          {visible.map((summary) => {
            const id = summary.program.id;
            const actions = programSwipeActions({
              onDuplicate: () => askCopy(id),
              onDelete: () => askDelete(summary),
            });
            return (
              // Décision de Hermann du 28/12/2026 : pendant la frappe, carte retirée en fondu, les autres remontent (`SearchMotionItem`) ;
              // hors recherche, carte posée à sa place comme avant.
              <SearchMotionItem key={id} style={styles.item} testID={`program-item-${id}`}>
                <SwipeActionsRow
                  actions={actions}
                  revealed={revealed === id}
                  onReveal={() => setRevealed(id)}
                  onHide={() => setRevealed((current) => (current === id ? null : current))}
                  onPress={() => {
                    if (revealed !== id) onOpen(id);
                  }}
                  accessibilityLabel={catalogueCardLabel(summary, today, formatName(summary.format ?? "FREE"))}
                  accessibilityHint={t.openAccessibility}
                  actionWidth={PROGRAM_ACTION_WIDTH}
                  // Recette du 26/11/2026 (après-midi) : règle unique du glisser-pour-options (`Pan` natif, `@/shared/gestures`).
                  nativeGesture
                  // D-726 (Hermann, 29/12/2026) : animation d'appui des cartes de catalogue (`useCardPress`, partagée).
                  pressFeedback
                  testID={`program-item-${id}-swipe`}
                >
                  <ProgramCatalogueCard summary={summary} today={today} silhouette={silhouette} />
                </SwipeActionsRow>
              </SearchMotionItem>
            );
          })}
          </SearchMotionProvider>
        </ScrollView>
      </SwipeScrollLockContext.Provider>
      <ProgramCopySheet
        source={copySource}
        today={today}
        saving={copySaving}
        failed={copyFailed}
        onCancel={() => {
          if (!copySaving) setCopySource(null);
        }}
        onConfirm={confirmCopy}
      />
      {/* Hermann, 13/12/2026 (« Terminer un programme », PROG 7c) : « Terminer ce programme ? » sur la ligne de la croix (`closeOnTop`),
          sans message ni « Annuler » ; « Avec ses routines » (rouge), « En gardant ses routines » (violet clair, seulement si des
          routines ont des créneaux à venir). Effets inchangés (D-547, D-574, D-592). [Titre, message `deletionMessage`, « Annuler » —
          remplacés.] */}
      {deleteCandidate !== null ? <ProgramTerminationDialog plan={deleteCandidate.plan} onCancel={() => setDeleteCandidate(null)} onTerminate={remove} /> : null}
    </View>
  );
}

/**
 * Confirmation « Terminer ce programme ? » (PROG 7c), partagée par la liste des programmes et, depuis le 22/12/2026, par « Terminer le
 * programme » de l'écran du programme (D-703 : dernière phase en fin fixe).
 */
export function ProgramTerminationDialog({ plan, onCancel, onTerminate }: { readonly plan: ProgramDeletionPlan; readonly onCancel: () => void; readonly onTerminate: (mode: ProgramDeletionMode) => void }) {
  return (
    <DecisionDialog
      stacked
      closeOnTop
      title={strings.programs.deletion.title}
      titleStyle={{ ...type.modalTitle, color: colors.dialogTitleText }}
      message=""
      messageStyle={{ ...type.dialogMessage, color: colors.dialogMessageText, textAlign: "center" }}
      cancelLabel={strings.programs.deletion.cancel}
      cancelLabelStyle={{ ...type.dialogNeutralActionLabel, color: colors.dialogNeutralActionText }}
      confirmLabel={strings.programs.deletion.withRoutines}
      confirmLabelStyle={type.dialogDestructiveActionLabel}
      confirmBordered={false}
      secondaryAction={plan.canKeepRoutines ? { label: strings.programs.deletion.keepRoutines, onPress: () => onTerminate("KEEP_ROUTINES") } : null}
      onCancel={onCancel}
      onConfirm={() => onTerminate("WITH_ROUTINES")}
      testIDPrefix="program-delete"
    />
  );
}

/** Lecture des cartes du catalogue ; `reload` à chaque retour au premier plan et après une action. */
export function useProgramSummaries(service: ProgramService | null): {
  readonly summaries: readonly ProgramSummary[] | null;
  readonly failed: boolean;
  readonly reload: () => void;
} {
  const [summaries, setSummaries] = useState<readonly ProgramSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const request = useRef(0);
  const reload = useCallback(() => {
    if (service === null) return;
    const id = ++request.current;
    service.listSummaries().then(
      (list) => {
        if (id !== request.current) return;
        setFailed(false);
        setSummaries(list);
      },
      (error: unknown) => {
        if (id !== request.current) return;
        console.error("Les programmes n'ont pas pu être chargés.", error);
        setFailed(true);
      },
    );
  }, [service]);
  useEffect(() => () => {
    request.current += 1;
  }, []);
  // Recette du 25/12/2026 : relue après l'annulation, par la croix, d'un programme créé (`ProgramService.onProgramsChanged`).
  useEffect(() => (service === null ? undefined : service.onProgramsChanged(reload)), [service, reload]);
  return { summaries, failed, reload };
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  toggleRow: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start" },
  toggleGroup: { flexDirection: "row", alignItems: "center" },
  toggleOption: { flexDirection: "row", alignItems: "center", minHeight: LABEL_LINE },
  toggleSeparator: { ...type.contextLine, color: CONTEXT_TEXT_COLOR, marginHorizontal: CONTEXT_SEPARATOR_GAP },
  toggleLabel: { ...type.contextLine, color: colors.textSecondary },
  toggleLabelSelected: { ...CONTEXT_LINE_SELECTED, color: colors.primary },
  toggleCount: { ...type.contextLine, color: CONTEXT_TEXT_COLOR, marginLeft: spacing[6] },
  // D-565 (recette du 23/11/2026, constat g) : la rangée porte les marges de 16, comme le catalogue des séances ; la carte ouverte
  // s'arrête à 8 de ses actions (`SWIPE_ACTIONS_GAP`). [Avant : carte à marges propres et actions décalées de 16 — écart de 24.]
  item: { paddingBottom: spacing[12], paddingHorizontal: layout.screenGutter },
  // Figma « PROG — 7 » : 370 × 90, fond #F9FAFC, liseré 0,5 #CCD1E0, rayon 8, ombre 0 2 10 rgba(26,26,38,0.08) ;
  // nom à 14 du haut et 16 du bord, lignes à 40 et 60.
  // D-694 : hauteur suivant la frise et sa légende ; 18 sous la frise (Figma : place du triangle d'aujourd'hui).
  card: {
    paddingBottom: 18,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 0.5,
    borderColor: colors.cardsBorder,
    borderRadius: 8,
    paddingHorizontal: spacing[16],
    paddingTop: 14,
    shadowColor: "#1A1A26",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  // D-545 : radio de 20 à 16 du bord droit, texte arrêté à 12 de lui.
  cardWithAccessory: { paddingRight: spacing[16] + PROGRAM_RADIO_SIZE + spacing[12] },
  cardAccessory: { position: "absolute", right: spacing[16], top: 0, bottom: 0, justifyContent: "center" },
  cardNameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  cardNameText: { flexShrink: 1 },
  cardName: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 16, color: colors.textPrimary },
  cardLine: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 12, color: CARD_MUTED, marginTop: 5 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing[16] },
  // Figma « PROG — 8 » : texte centré, 290 de large, Inter Medium 14 #9499A8.
  emptyMessage: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 14, color: CARD_MUTED, textAlign: "center", width: 290 },
  message: { ...type.body, color: colors.textSecondary, textAlign: "center", paddingVertical: spacing[24] },
  error: { ...type.supporting, color: colors.danger, marginBottom: spacing[8], paddingHorizontal: layout.screenGutter },
  retry: { paddingHorizontal: spacing[16], paddingVertical: spacing[8], borderRadius: 20, backgroundColor: colors.primary },
  retryLabel: { ...type.button, color: colors.background },
});
