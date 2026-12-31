import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import type { BodyZone } from "@/domain/body-zones/BodyZone";
import { isBodyZoneAssignable, BODY_ZONE_NAME_MAX_LENGTH, validateBodyZoneName } from "@/domain/body-zones/BodyZone";
import { groupBodyZones, type DimensionGroup } from "@/domain/catalogue/dimensionReferentials";
import type { Silhouette } from "@/domain/preferences/Profile";
import { recordKeyboardJournal, startKeyboardJournal } from "@/features/diagnostics/keyboardJournal";
import { FittedPickerSheet } from "@/features/reference-data/FittedPickerSheet";
import { ReferenceValueDialog } from "@/features/reference-data/ReferenceValueDialog";
import type { ReferentialPickerSource } from "@/features/reference-data/ReferentialPickerSource";
import {
  notifyBodyZonesReferentialChanged,
  useReferentialService,
} from "@/features/reference-data/ReferentialServiceContext";
import { BodyZoneSelector } from "@/features/sessions/BodyZoneSelector";
import { strings } from "@/shared/i18n";
import { DimensionOptionGroups, type DimensionMenuGroup } from "@/shared/ui/CatalogueDimensionFilters";
import { ENTRY_MENU_ACTION } from "@/shared/ui/entryMenuAction";
import { CloseCircleAction, HeaderGlassButton } from "@/shared/ui/HeaderCircleAction";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { colors, dimensions, fixedRadii, minTouchTarget, spacing, type } from "@/shared/ui/tokens";
import { FadeText, FadeView } from "@/shared/ui/Fade";

export type BodyZonePickerModalProps = {
  selectedIds: readonly string[];
  /** « Confirmer » applique la sélection — jamais appelé en fermant sans confirmer (ABA5D2662CA69). */
  onConfirm: (ids: readonly string[]) => void;
  onClose: () => void;
  /**
   * Silhouette du Profil (CE-UI-09 L2805, T13). PRE-3 (Figma « Zones
   * corporelles ») : elle reste portée par le contrôle d'accès de l'éditeur,
   * jamais répétée dans chaque option — prop conservée pour les appelants.
   */
  silhouette?: Silhouette | null;
  /**
   * PRE-4 story 4.6 (FR-22-10, AC9) : présentation de la feuille, vraie par défaut (rendu
   * PRE-3). L'appelant qui rend le focus à son déclencheur APRÈS la fermeture garde la feuille
   * montée, passe `visible={false}` et attend `onDismissed` (`useReferenceSheet`).
   */
  visible?: boolean;
  /** `onDismiss` du `Modal` : fin de la fermeture animée (iOS). */
  onDismissed?: () => void;
  /**
   * Q53 (7) : une Zone supprimée depuis cette feuille quitte immédiatement la sélection de
   * l'Exercice courant, sans attendre ✓ — l'appelant la retire de son Brouillon. `undefined` :
   * seule la sélection de la feuille change (comportement PRE-3).
   */
  onZoneRetired?: (zoneId: string) => void;
  /**
   * Fiche de mouvement (Hermann, 28/12/2026 : « faire apparaître / disparaitre toutes les fenêtre de classification dans une fenêtre
   * en fondu au centre de l'écran avec voile grisé ») : fenêtre centrée en fondu (`FittedPickerSheet.centered`). Absent : feuille
   * montée du bas, inchangée (Éditeur d'Exercice).
   */
  centered?: boolean;
};

const BODY_ZONE_SOURCE: ReferentialPickerSource = {
  testIDPrefix: "body-zone-picker",
  selectorTestID: "body-zone-selector",
  journalName: "zones",
  texts: strings.referenceData.bodyZone,
  createLabel: strings.executionParameters.referenceSheets.zoneCreateAction,
  usedMessage: strings.referenceData.deleteConfirm.bodyZoneUsedMessage,
  atLeastOneRequired: strings.referenceData.bodyZone.atLeastOneRequired,
  list: (service) => service.listBodyZones(),
  create: (service, name) => service.createBodyZone({ name }),
  rename: (service, id, name) => service.renameBodyZone(id, name),
  retire: (service, id) => service.retireBodyZone(id),
  isUsed: (service, id) => service.isBodyZoneUsed(id),
  notifyChanged: notifyBodyZonesReferentialChanged,
};

/**
 * Zones de la fiche de mouvement présentées comme le filtre Zones corporelles (Hermann, 27/12/2026 : « Nouvelle fiche de mouvement :
 * Zone corporelles / Matériel / : le contenu et le format de la modale ne correspond pas à celui du filtre zone corporelle. ») : mêmes
 * familles (Haut du corps, Tronc, Bas du corps), même ordre, zones créées par l'utilisateur ensuite, sans titre (`groupBodyZones`).
 */
const BODY_ZONE_FILTER_SOURCE: ReferentialPickerSource = { ...BODY_ZONE_SOURCE, groups: (zones) => groupBodyZones(zones) };

/**
 * Feuille des Zones corporelles. `filterLayout` : fiche de mouvement (27/12/2026), présentation du filtre ; absent : feuille des Zones
 * d'un exercice, inchangée.
 */
export function BodyZonePickerModal({ filterLayout = false, ...props }: BodyZonePickerModalProps & { readonly filterLayout?: boolean }) {
  return <ReferentialPickerModal {...props} source={filterLayout ? BODY_ZONE_FILTER_SOURCE : BODY_ZONE_SOURCE} />;
}

/**
 * Groupes du filtre ramenés aux valeurs de la feuille : une valeur du filtre absente de la feuille n'est pas proposée (elle ne peut pas
 * être enregistrée) ; libellé = nom de la valeur enregistrée ; une valeur de la feuille qu'aucun groupe ne porte (matériel créé sous un
 * nom rattaché à un emplacement, « Rameur ») est ajoutée au groupe sans titre de fin, pour rester sélectionnable. Une valeur n'apparaît
 * qu'une fois.
 */
export function pickerGroups(groups: readonly DimensionGroup[], values: readonly BodyZone[]): readonly { readonly id: string; readonly label: string; readonly values: readonly BodyZone[] }[] {
  const byId = new Map(values.map((value) => [value.id, value] as const));
  const placed = new Set<string>();
  const result = groups.map((group) => ({
    id: group.id,
    label: group.label,
    values: group.values.flatMap((entry) => {
      const value = byId.get(entry.id);
      if (value === undefined || placed.has(value.id)) return [];
      placed.add(value.id);
      return [value];
    }),
  }));
  const leftovers = values.filter((value) => !placed.has(value.id));
  if (leftovers.length > 0) {
    const others = result.find((group) => group.id === "autres");
    if (others !== undefined) others.values.push(...leftovers);
    else result.push({ id: "autres", label: "", values: leftovers });
  }
  return result.filter((group) => group.values.length > 0);
}

/**
 * Modale de sélection des Zones corporelles (V2-PRE-2, plan §6.5 ; CE-UI-09
 * L2769-2857, §4.10 L128-145) : sélection multiple, validée explicitement
 * par `Confirmer` — fermer sans confirmer restaure la sélection précédente.
 * Création, renommage et suppression logique par appui long (D4/D-259) ;
 * aucune couleur n'est jamais proposée ni stockée pour une Zone.
 */
export function ReferentialPickerModal({
  source,
  selectedIds,
  onConfirm,
  onClose,
  visible = true,
  onDismissed,
  onZoneRetired,
  centered = false,
}: BodyZonePickerModalProps & { readonly source: ReferentialPickerSource }) {
  const referentialService = useReferentialService();
  const [zones, setZones] = useState<readonly BodyZone[] | null>(null);
  const [working, setWorking] = useState<readonly string[]>(selectedIds);
  const [isCreating, setIsCreating] = useState(false);
  // Recette 3 (N-01/N-02) : une seule création en vol ; des appuis répétés sur ↑
  // pendant l’écriture ne créent jamais de doublon.
  const isCreateInFlightRef = useRef(false);
  const [newName, setNewName] = useState("");
  const [longPressTarget, setLongPressTarget] = useState<BodyZone | null>(null);
  const [editTarget, setEditTarget] = useState<BodyZone | null>(null);
  // Recette 1 (F-03) : le formulaire de création/modification est en bas de la
  // liste ; il est ramené en vue à son ouverture et à l'apparition du clavier.
  const scrollRef = useRef<ScrollView>(null);
  const isEntryFormOpen = isCreating || editTarget !== null;
  // Recette 2 (N-01/N-02) : clavier ouvert → espace réduit entre le formulaire et le clavier.
  const [isKeyboardShown, setIsKeyboardShown] = useState(false);
  useEffect(() => {
    // Recette 3 (N-01) : journal observateur clavier / focus, lu par routine://diagnostic-updates.
    startKeyboardJournal();
    recordKeyboardJournal(`${source.journalName} : feuille ouverte`);
    const shown = Keyboard.addListener("keyboardWillShow", () => setIsKeyboardShown(true));
    const hidden = Keyboard.addListener("keyboardWillHide", () => setIsKeyboardShown(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, [source.journalName]);
  function revealEntryForm() {
    if (isEntryFormOpen) scrollRef.current?.scrollToEnd({ animated: true });
  }
  useEffect(() => {
    if (!isEntryFormOpen) return;
    const subscription = Keyboard.addListener("keyboardDidShow", () => scrollRef.current?.scrollToEnd({ animated: true }));
    return () => subscription.remove();
  }, [isEntryFormOpen]);
  const [editName, setEditName] = useState("");
  const [duplicateError, setDuplicateError] = useState(false);
  const [writeError, setWriteError] = useState(false);
  const [deleteTargetUsed, setDeleteTargetUsed] = useState(false);
  const [atLeastOneNotice, setAtLeastOneNotice] = useState(false);
  // R10 (CE-UI-09 L2840) : le focus d'accessibilité revient explicitement
  // à cette liste après Annuler/Supprimer confirmé (jamais après Modifier).
  const listRef = useRef<View>(null);
  // Story 4.6 : entrée visée par le menu ouvert (résultats asynchrones périmés ignorés) et
  // champ du formulaire (focus après `Modifier`).
  const menuTargetIdRef = useRef<string | null>(null);
  const entryInputRef = useRef<TextInput>(null);
  const t = source.texts;
  const prefix = source.testIDPrefix;

  // Q53 : Zones DÉJÀ retirées à l'ouverture de la feuille et affectées à cet Exercice —
  // relevées à la première lecture du référentiel, jamais recalculées. Une Zone supprimée
  // depuis cette feuille n'en fait jamais partie (Q53 (7)).
  const [retiredAtOpeningIds, setRetiredAtOpeningIds] = useState<readonly string[] | null>(null);

  function reload() {
    source.list(referentialService).then((list) => {
      setZones(list);
      setRetiredAtOpeningIds(
        (current) =>
          current ?? list.filter((zone) => !isBodyZoneAssignable(zone) && selectedIds.includes(zone.id)).map((zone) => zone.id),
      );
    });
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [referentialService]);

  // R6 : relit cette modale ET notifie la Composition (`CompositionScreen`)
  // qu'une Zone a été créée, renommée ou supprimée — jamais appelé au
  // montage initial (`reload()` seul), uniquement après une écriture
  // réussie (D2/D4).
  function reloadAndNotify() {
    reload();
    source.notifyChanged();
  }

  // PRE-4, décision Q53 de Hermann (2026-10-18, remplace Q49 b pour les Zones) : une Zone
  // retirée AVANT l'ouverture (depuis un autre Exercice) et affectée à CET Exercice reste
  // listée, cochée et interactive (fond rouge clair, `BodyZoneSelector`) pour être conservée,
  // remplacée ou décochée ; décochée, elle reste listée jusqu'à la fermeture. Une Zone retirée
  // non affectée à cet Exercice n'est jamais proposée (D-210), ni une Zone supprimée depuis
  // cette feuille (Q53 (7)).
  const visibleZones = (zones ?? []).filter(
    (zone) => isBodyZoneAssignable(zone) || (retiredAtOpeningIds ?? []).includes(zone.id),
  );
  const canAddZone = validateBodyZoneName(newName).ok;
  const canSaveEdit = validateBodyZoneName(editName).ok;

  function handleToggle(zoneId: string) {
    setAtLeastOneNotice(false);
    setWorking((current) => {
      if (current.includes(zoneId)) {
        if (source.atLeastOneRequired !== null && current.length <= 1) {
          setAtLeastOneNotice(true);
          return current;
        }
        return current.filter((id) => id !== zoneId);
      }
      // Limite atteinte (Spécialités, 27/12/2026) : aucune valeur de plus ; décocher en libère une.
      if (source.maxSelected !== undefined && current.length >= source.maxSelected.count) return current;
      return [...current, zoneId];
    });
  }
  // Limite atteinte ou déjà dépassée (fiche enregistrée avant la limite : rien n'est tronqué, les valeurs se décochent).
  const isSelectionFull = source.maxSelected !== undefined && working.length >= source.maxSelected.count;

  /** Groupes du filtre en options de la fenêtre : limite, valeur retirée (Q53), valeur modifiable (D4/D-259, story 4.6). */
  function filterGroups(groups: readonly DimensionGroup[]): readonly DimensionMenuGroup[] {
    return pickerGroups(groups, visibleZones).map((group) => {
      const dot = source.groupDot?.(group.id);
      return {
        id: group.id,
        label: group.label,
        ...(dot !== undefined ? { dot } : {}),
        options: group.values.map((zone) => {
          const isRetired = !zone.isActive;
          return {
            id: zone.id,
            label: zone.name,
            count: null,
            ...(isSelectionFull ? { disabled: true } : {}),
            ...(isRetired ? { retired: true, accessibilityLabel: t.retiredAccessibilityLabel.replace("{name}", () => zone.name) } : {}),
            ...(source.fixed !== true && !isRetired ? { editable: true } : {}),
          };
        }),
      };
    });
  }

  function handleConfirm() {
    onConfirm(working);
    onClose();
  }

  async function handleCreate() {
    if (isCreateInFlightRef.current) {
      return;
    }
    const validated = validateBodyZoneName(newName);
    if (!validated.ok) {
      return;
    }
    setWriteError(false);
    isCreateInFlightRef.current = true;
    try {
      const result = await source.create(referentialService, validated.value);
      if (result.status === "DUPLICATE") {
        setDuplicateError(true);
        return;
      }
      reloadAndNotify();
      // Recette 3 (N-01/N-02) : le formulaire reste ouvert après ↑ — son champ garde
      // le focus, donc le clavier reste affiché ; le nom est vidé comme avant.
      setNewName("");
      setDuplicateError(false);
      if (result.status === "OK") {
        setWorking((current) =>
          current.includes(result.value.id) ? current : [...current, result.value.id],
        );
      }
    } catch (error) {
      console.error("La Zone n'a pas pu être créée.", error);
      setWriteError(true);
    } finally {
      isCreateInFlightRef.current = false;
    }
  }

  function openEdit(zone: BodyZone) {
    recordKeyboardJournal(`${source.journalName} : Modifier`);
    setEditTarget(zone);
    setEditName(zone.name);
    setDuplicateError(false);
    setWriteError(false);
    setLongPressTarget(null);
  }

  async function handleSaveEdit() {
    recordKeyboardJournal(`${source.journalName} : Enregistrer`);
    if (!editTarget) {
      return;
    }
    const validated = validateBodyZoneName(editName);
    if (!validated.ok) {
      return;
    }
    setWriteError(false);
    try {
      const renamed = await source.rename(referentialService, editTarget.id, validated.value);
      if (renamed.status === "DUPLICATE") {
        setDuplicateError(true);
        return;
      }
      reloadAndNotify();
      setEditTarget(null);
      setDuplicateError(false);
    } catch (error) {
      console.error("La Zone n'a pas pu être modifiée.", error);
      setWriteError(true);
    }
  }

  async function openDeleteConfirm(zone: BodyZone) {
    const used = await source.isUsed(referentialService, zone.id);
    // Revue 4.6 : un résultat arrivé après le changement de cible (autre entrée) est périmé.
    if (menuTargetIdRef.current !== zone.id) return;
    setDeleteTargetUsed(used);
  }

  /** Menu d'appui long D-354, ouvert par l'appui long ou par son action accessible (story 4.6, AC8). */
  function openEntryMenu(zone: BodyZone) {
    recordKeyboardJournal(`${source.journalName} : appui long « ${zone.name} »`);
    menuTargetIdRef.current = zone.id;
    setDeleteTargetUsed(false);
    setLongPressTarget(zone);
    void openDeleteConfirm(zone);
  }

  /**
   * Story 4.6 (FR-22-09, AC8) : action accessible « Modifier ou supprimer », ignorée tant que
   * le formulaire de création ou de modification est ouvert, ou qu'un menu l'est déjà ;
   * l'appui long PRE-3 n'est pas concerné.
   */
  function runEntryMenuAction(zone: BodyZone) {
    if (isEntryFormOpen || longPressTarget !== null) return;
    openEntryMenu(zone);
  }

  // Story 4.6 (FR-22-10, AC9) : après `Modifier`, le focus VoiceOver va au champ de nom.
  useEffect(() => {
    if (editTarget !== null && entryInputRef.current) {
      AccessibilityInfo.sendAccessibilityEvent(entryInputRef.current, "focus");
    }
  }, [editTarget]);

  async function handleDelete() {
    if (!longPressTarget) {
      return;
    }
    try {
      await source.retire(referentialService, longPressTarget.id);
      reloadAndNotify();
      // Q53 (7), précision de Hermann du 2026-10-18 : dans l'Exercice depuis lequel la
      // suppression est faite, la Zone disparaît immédiatement de la liste et de la sélection
      // (comportement PRE-3), et de la sélection de l'Exercice (`onZoneRetired`). Les AUTRES
      // Exercices qui l'avaient la gardent, affichée en rouge dans leur feuille. Sélection
      // vidée : avis « au moins une Zone » (règle existante) ; `Terminer` reste inactif.
      const retiredId = longPressTarget.id;
      const remaining = working.filter((id) => id !== retiredId);
      setWorking(remaining);
      if (source.atLeastOneRequired !== null && remaining.length === 0 && working.length > 0) {
        setAtLeastOneNotice(true);
      }
      onZoneRetired?.(retiredId);
      setLongPressTarget(null);
    } catch (error) {
      console.error("La Zone n'a pas pu être supprimée.", error);
      setLongPressTarget(null);
      setWriteError(true);
    }
  }

  return (
    // Hermann, 23 et 24/12/2026 : feuille à la hauteur du contenu, posée sur l’écran sans le déplacer (`FittedPickerSheet`), au-dessus du clavier (F-03).
    // [`Modal` à grande hauteur et `KeyboardAvoidingView` (x-dedans, 06/11/2026) — remplacés sur iOS.]
    <FittedPickerSheet
      visible={visible}
      ready={zones !== null}
      onClose={onClose}
      onDismissed={onDismissed}
      centered={centered}
      // Hermann, 28/12/2026 : « non un appui sur le voile valide » — l'appui sur le voile fait exactement ce que fait ✓ (même
      // fonction : sélection transmise, puis fermeture en fondu). Formulaire de création ou de modification ouvert : ✓ reste visible et
      // ne crée ni ne renomme rien (↑ et Enregistrer le font) ; le voile non plus. Menu d'appui long ou confirmation ouverts : ✓ est
      // sous leur calque, le voile ne fait rien.
      onPressVeil={longPressTarget ? undefined : handleConfirm}
      testID={`${prefix}-backdrop`}
      dialog={longPressTarget ? (
        <ReferenceValueDialog
          // Revue 4.6 : une autre entrée remonte le dialogue (jamais l'étape `delete` d'une autre).
          key={longPressTarget.id}
          focusOnOpen
          inFittedSheet
          name={longPressTarget.name}
          isUsed={deleteTargetUsed}
          // PRE-4 story 4.3 (FR-20-09, bilan §4.3) : message propre à une Zone utilisée ;
          // le reste de la suppression garde le comportement PRE-3 validé.
          usedMessage={source.usedMessage}
          onCancel={() => setLongPressTarget(null)}
          onModify={() => openEdit(longPressTarget)}
          onDelete={handleDelete}
          testIDPrefix={`${prefix}-long-press`}
          returnFocusRef={listRef}
        />
      ) : null}
    >
        <View style={styles.card} accessibilityViewIsModal testID={`${prefix}-sheet`}>
          <View style={styles.sheetHeader} testID={`${prefix}-header`}>
            {/* D-593 (Hermann, 24/11/2026 : « Ces boutons doivent utiliser le même composant que les autres ») : cercle blanc standard. [Croix grise sur fond gris — remplacée.] */}
            <CloseCircleAction onPress={onClose} accessibilityLabel={t.closeAccessibilityLabel} testID={`${prefix}-close`} />
            <Text style={styles.sheetTitle} accessibilityRole="header">
              {t.title}
            </Text>
            {/* Verre natif à l'appui (Hermann, 28/12/2026 : « Reproduit cette animation pour le bouton de la croix, du retour et de la
                coche en haut des différents écrans, des modales et des fenêtres ») : bouton rond d'en-tête partagé ; rond et action inchangés. */}
            <HeaderGlassButton
              onPress={handleConfirm}
              accessibilityRole="button"
              accessibilityLabel={t.confirmAction}
              hitSlop={5}
              style={styles.sheetValidate}
              glassTint={colors.primary}
              glassRadius={19}
              contentKey="wheel-action-validate"
              testID={`${prefix}-confirm`}
            >
              <KodjoIcon name="wheel-action-validate" />
            </HeaderGlassButton>
          </View>
        <ScrollView
          ref={scrollRef}
          onContentSizeChange={revealEntryForm}
          contentContainerStyle={[styles.cardContent, isKeyboardShown ? styles.cardContentWithKeyboard : null]}
          keyboardShouldPersistTaps="handled"
          testID={`${prefix}-card`}
        >

          {writeError ? (
            <FadeText style={styles.errorText} testID={`${prefix}-write-error`}>
              {strings.referenceData.writeError}
            </FadeText>
          ) : null}

          {atLeastOneNotice ? (
            <FadeText style={styles.notice} testID={`${prefix}-at-least-one-notice`}>
              {source.atLeastOneRequired}
            </FadeText>
          ) : null}

          {/* Hermann, 27/12/2026 : « Quand trois sont cochées, les autres sont grisées, avec une ligne grise « 3 spécialités au plus » ».
              Ligne placée là où la feuille met déjà ses avis, au-dessus de la liste. */}
          {isSelectionFull && source.maxSelected !== undefined ? (
            <FadeText style={styles.limitNotice} testID={`${prefix}-limit-notice`}>
              {source.maxSelected.notice}
            </FadeText>
          ) : null}

          {/* [« N sélectionnés » (Matériel, Spécialités) — retiré le 27/12/2026, Hermann : « supprimer la ligne "N sélectionnées" ».] */}

          {/* Story 4.6 (FR-22-10, AC9) : menu ouvert, la liste est retirée de l'accessibilité sur
              Android (sur iOS, `accessibilityViewIsModal` du calque suffit). */}
          <View ref={listRef} importantForAccessibility={longPressTarget ? "no-hide-descendants" : "auto"}>
            {source.groups === undefined ? (
              <BodyZoneSelector
                zones={visibleZones}
                selectedIds={working}
                onToggle={handleToggle}
                accessibilityLabel={t.title}
                {...(source.fixed === true ? {} : { onLongPressZone: openEntryMenu, onEntryMenuAction: runEntryMenuAction })}
                testIDPrefix={source.selectorTestID}
                retiredAccessibilityLabel={t.retiredAccessibilityLabel}
                {...(isSelectionFull ? { uncheckedDisabled: true } : {})}
              />
            ) : (
              // Fiche de mouvement (27/12/2026) : groupes et puces de la fenêtre de filtre de la même dimension, sans compteur.
              // [Spécialités : une liste `BodyZoneSelector` par famille, titre gris de 12 — remplacé le 27/12/2026.]
              <View style={styles.filterGroups} accessibilityLabel={t.title} testID={source.selectorTestID}>
                <DimensionOptionGroups
                  groups={filterGroups(source.groups(visibleZones))}
                  selected={new Set(working)}
                  onToggle={handleToggle}
                  testID={prefix}
                  optionTestID={(id) => `${source.selectorTestID}-tag-${id}`}
                  onLongPressOption={(id) => {
                    const zone = visibleZones.find((item) => item.id === id);
                    if (zone !== undefined) openEntryMenu(zone);
                  }}
                  entryMenuAction={{
                    name: ENTRY_MENU_ACTION,
                    label: strings.referenceData.longPressDialog.accessibilityAction,
                    run: (id) => {
                      const zone = visibleZones.find((item) => item.id === id);
                      if (zone !== undefined) runEntryMenuAction(zone);
                    },
                  }}
                />
              </View>
            )}
          </View>

          {/* Recette 3 (N-01) : UN SEUL champ pour la création et la modification. Passer de l’une
              à l’autre (Modifier, Annuler, Enregistrer) ne démonte jamais le champ focalisé : le clavier
              déjà affiché reste affiché, sans descendre ni remonter. La modification passe avant la
              création, dont le texte est conservé et revient ensuite. « Saisie inline » 4683:6336 : ↑ dans
              le champ en création ; en modification, Annuler / Enregistrer sous le champ. */}
          {source.fixed === true ? null : isEntryFormOpen ? (
            <FadeView style={styles.newEntryContainer} testID={editTarget ? `${prefix}-edit-row` : `${prefix}-new-row`}>
              <View style={styles.inlineField}>
                <TextInput
                  ref={entryInputRef}
                  value={editTarget ? editName : newName}
                  onChangeText={(text) => {
                    if (editTarget) {
                      setEditName(text);
                    } else {
                      setNewName(text);
                    }
                    setDuplicateError(false);
                  }}
                  placeholder={editTarget ? undefined : t.newEntry.placeholder}
                  placeholderTextColor={colors.textSecondary}
                  accessibilityLabel={editTarget ? strings.referenceData.renameDialog.nameLabel : t.newEntry.placeholder}
                  maxLength={BODY_ZONE_NAME_MAX_LENGTH}
                  autoFocus
                  onFocus={() => recordKeyboardJournal(`${source.journalName} : champ focus`)}
                  onBlur={() => recordKeyboardJournal(`${source.journalName} : champ blur`)}
                  style={[styles.newEntryInput, editTarget ? null : styles.inlineFieldInput]}
                  testID={editTarget ? `${prefix}-edit-name-input` : `${prefix}-new-name-input`}
                />
                {editTarget ? null : (
                  <Pressable
                    disabled={!canAddZone}
                    onPress={handleCreate}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !canAddZone }}
                    accessibilityLabel={t.newEntry.addAccessibilityLabel}
                    hitSlop={(minTouchTarget - INLINE_SEND_SIZE) / 2}
                    style={[styles.inlineSend, !canAddZone ? styles.inlineSendDisabled : null]}
                    testID={`${prefix}-new-add`}
                  >
                    <Text style={styles.inlineSendSymbol}>↑</Text>
                  </Pressable>
                )}
              </View>
              {duplicateError ? (
                <FadeText style={styles.errorText} testID={editTarget ? `${prefix}-edit-error` : `${prefix}-new-error`}>
                  {strings.referenceData.renameDialog.duplicateError}
                </FadeText>
              ) : null}
              {editTarget ? (
                <FadeView style={styles.newEntryActionsRow}>
                  <Pressable
                    onPress={() => {
                      recordKeyboardJournal(`${source.journalName} : Annuler la modification`);
                      setEditTarget(null);
                      setDuplicateError(false);
                      setWriteError(false);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={strings.referenceData.renameDialog.cancelAction}
                    style={styles.neutralAction}
                    testID={`${prefix}-edit-cancel`}
                  >
                    <Text style={styles.neutralActionLabel}>{strings.referenceData.renameDialog.cancelAction}</Text>
                  </Pressable>
                  <Pressable
                    disabled={!canSaveEdit}
                    onPress={handleSaveEdit}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !canSaveEdit }}
                    accessibilityLabel={strings.referenceData.renameDialog.saveAction}
                    style={[styles.primaryAction, !canSaveEdit ? styles.primaryActionDisabled : null]}
                    testID={`${prefix}-edit-save`}
                  >
                    <Text style={styles.primaryActionLabel}>{strings.referenceData.renameDialog.saveAction}</Text>
                  </Pressable>
                </FadeView>
              ) : null}
            </FadeView>
          ) : (
            <Pressable
              onPress={() => setIsCreating(true)}
              accessibilityRole="button"
              accessibilityLabel={t.createAction}
              hitSlop={CREATE_ACTION_HIT_SLOP}
              style={styles.createAction}
              testID={`${prefix}-create-action`}
            >
              <KodjoIcon name="action-add" size={16} testID={`${prefix}-create-icon`} />
              <Text style={styles.createActionLabel}>{source.createLabel}</Text>
            </Pressable>
          )}

        </ScrollView>
        </View>
    </FittedPickerSheet>
  );
}

/** Action « Envoyer » figée (4683:6336) : cercle 32, marge interne droite 8. */
const INLINE_SEND_SIZE = 32;

/**
 * PRE-4 story 4.6 (FR-22-04, AC4) : cible de `Créer une zone corporelle` portée à 44 de haut
 * sans agrandir la pilule de 32 (rendu PRE-3 inchangé) — 12 sous la pilule, dans la marge
 * basse de 24 du contenu ; rien au-dessus : la cible des Zones (`hitSlop` 8) déborde déjà
 * dans l'écart de 16, et 8 restent entre les deux cibles.
 */
const CREATE_ACTION_HIT_SLOP = { top: 0, bottom: 12, left: 0, right: 0 } as const;

const styles = StyleSheet.create({
  // [PRE-3 (Figma « Modale — … de l'exercice ») : feuille ancrée en bas, poignée, voile commun — remplacés le 06/11/2026
  // (x-dedans) par la feuille native du système :] racine blanche sur toute la hauteur de la feuille ; en-tête ✕ / titre / ✓
  // séparé par un trait.
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    // Recette 1 (T-61) : hauteur minimale, jamais fixe — le titre agrandi n’est pas rogné.
    minHeight: 56,
    marginHorizontal: spacing[12],
    paddingHorizontal: 5,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  sheetTitle: {
    ...type.modalTitle,
    color: colors.textPrimary,
    flexShrink: 1,
    textAlign: "center",
  },
  sheetCancel: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceSubtle,
  },
  sheetValidate: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  card: {
    width: "100%",
    // R4 (CE-UI-09 L2796, L2808) : la liste des Zones et la carte de création/renommage défilent toujours, quel que soit le
    // nombre d'entrées ou l'ouverture du clavier. [Hauteur bornée à 90 %, coins arrondis — remplacés le 06/11/2026
    // (x-dedans) : la carte remplit la feuille native.]
    // [23/12/2026 : carte à la hauteur de son contenu, resserrée (défilement) à la hauteur maximale de la feuille.]
    flexGrow: 1,
    flexShrink: 1,
    backgroundColor: colors.background,
  },
  cardContentWithKeyboard: {
    paddingBottom: spacing[8],
  },
  cardContent: {
    padding: spacing[24],
    gap: spacing[16],
  },
  // Écart entre les groupes de la fenêtre de filtre (`menuContent` de `DimensionMenu`). [`selectedCount`, `groups`, `group`, `groupTitle`
  // gris de 12 — remplacés le 27/12/2026.]
  filterGroups: {
    gap: spacing[8],
  },
  notice: {
    ...type.body,
    color: colors.danger,
  },
  // Ligne grise « 3 spécialités au plus » (27/12/2026) : même texte que l'avis, en gris.
  limitNotice: {
    ...type.body,
    color: colors.textSecondary,
  },
  // PRE-3 (Figma « Créer une … ») : pilule 32, contour primarySoft, Regular 12 primary, icône 16.
  createAction: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[4],
    height: 32,
    paddingHorizontal: spacing[8],
    borderRadius: fixedRadii[16],
    borderWidth: 1,
    borderColor: colors.primarySoft,
    backgroundColor: colors.background,
  },
  createActionLabel: {
    ...type.supporting,
    color: colors.primary,
  },
  newEntryContainer: {
    gap: spacing[12],
  },
  newEntryInput: {
    ...type.body,
    width: "100%",
    color: colors.textPrimary,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: dimensions.exerciseTextField.radius,
    paddingHorizontal: dimensions.exerciseTextField.paddingHorizontal,
    height: dimensions.exerciseTextField.height,
  },
  inlineField: {
    justifyContent: "center",
  },
  inlineFieldInput: {
    paddingRight: INLINE_SEND_SIZE + spacing[8] * 2,
  },
  inlineSend: {
    position: "absolute",
    right: spacing[8],
    width: INLINE_SEND_SIZE,
    height: INLINE_SEND_SIZE,
    borderRadius: INLINE_SEND_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  inlineSendDisabled: {
    backgroundColor: colors.disabled,
  },
  inlineSendSymbol: {
    ...type.button,
    color: colors.background,
  },
  newEntryActionsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: spacing[12],
  },
  errorText: {
    ...type.caption,
    color: colors.danger,
  },
  neutralAction: {
    height: dimensions.categoryTag.visualHeight,
    borderRadius: dimensions.categoryTag.visualHeight / 2,
    paddingHorizontal: spacing[16],
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.dialogNeutralActionBackground,
  },
  neutralActionLabel: {
    ...type.button,
    color: colors.dialogNeutralActionText,
  },
  primaryAction: {
    height: dimensions.categoryTag.visualHeight,
    borderRadius: dimensions.categoryTag.visualHeight / 2,
    paddingHorizontal: spacing[16],
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  primaryActionDisabled: {
    backgroundColor: colors.disabled,
  },
  primaryActionLabel: {
    ...type.button,
    color: colors.background,
  },
});
