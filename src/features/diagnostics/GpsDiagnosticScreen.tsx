import { useRouter } from "expo-router";
import { useContext, useEffect, useState, useSyncExternalStore } from "react";
import { Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { compileExecutablePlan } from "@/domain/execution/plan";
import { createSessionSnapshot } from "@/domain/sessions/sessionSnapshot";
import type { ExecutionMode } from "@/domain/activities/ExecutionParameters";
import { DEFAULT_FILTER_SETTINGS, type FilterSettings } from "@/features/distance-spike/distanceAccumulator";
import { targetAllowed } from "@/features/distance-spike/distanceRouting";
import { DISTANCE_UNITS, distanceObjective, type DistanceUnit } from "@/features/distance-spike/distanceUnits";
import { gpsSpikeRuntime } from "@/features/distance-spike/GpsSpikeRuntime";
import { requestLocationPermissions } from "@/features/distance-spike/locationTask";
import { recetteConfigStore, type ExerciseRole } from "@/features/distance-spike/recetteConfig";
import { gpsSpikeSignalRecorder } from "@/features/distance-spike/signalRecorder";
import { gpsSpikeEnabled } from "@/features/distance-spike/spikeEnabled";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { colors, spacing, type } from "@/shared/ui/tokens";

/**
 * Spike Distance / GPS (Issue #465, PLAN_APPROVED R1) — contrôle de diagnostic ISOLÉ, ouvert uniquement par le lien
 * `routine-gps://diagnostic-gps` de la variante « Routine GPS » (aucun écran du produit n'y mène ; ailleurs : « indisponible »).
 *
 * - Simule le réglage GPS de la séance (désactivé par défaut) : séance de recette et rôle de chaque exercice (Cible,
 *   Complémentaire, Échec déclaré), objectif dans l'unité choisie. Mémoire de l'application seulement.
 * - Permissions (premier plan, puis « Toujours »), seuils de filtrage (hypothèses de recette), mesure en direct par étape.
 * - Journal SANS coordonnées, exportable en texte (feuille de partage native) pour être joint à l'Issue.
 */
type RoleKind = "NONE" | ExerciseRole["kind"];
type ExerciseRow = { readonly id: string; readonly name: string; readonly mode: ExecutionMode | null; readonly carriedByFormat: boolean };
type Draft = { readonly kind: RoleKind; readonly value: string; readonly unit: DistanceUnit };

const ROLE_LABELS: Readonly<Record<RoleKind, string>> = { NONE: "Aucun", TARGET: "Cible", COMPLEMENTARY: "Complémentaire", FAILURE_DECLARED: "Échec déclaré" };
const ROLE_ORDER: readonly RoleKind[] = ["NONE", "TARGET", "COMPLEMENTARY", "FAILURE_DECLARED"];
const SETTING_LABELS: Readonly<Record<keyof FilterSettings, string>> = {
  maxAccuracyM: "Précision max (m)",
  maxAgeMs: "Âge max à réception (ms)",
  maxSpeedMps: "Vitesse max (m/s)",
  minStepM: "Pas minimal (m)",
  jitterFactor: "Facteur anti-dérive",
  anchorTimeoutMs: "Délai d'ancrage (ms)",
  lossGapMs: "Écart de perte (ms)",
  freshnessMs: "Fraîcheur pour l'atteinte (ms)",
};

export function GpsDiagnosticScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  if (!gpsSpikeEnabled()) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + spacing[16] }]} testID="gps-diagnostic-unavailable">
        <Text style={styles.title}>Diagnostic GPS indisponible</Text>
        <Text style={styles.caption}>Réservé à la variante expérimentale « Routine GPS ».</Text>
        <Pressable onPress={() => router.back()} accessibilityRole="button" style={styles.button}>
          <Text style={styles.buttonLabel}>Retour</Text>
        </Pressable>
      </View>
    );
  }
  return <GpsDiagnosticContent />;
}

function GpsDiagnosticContent() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const sessionService = useContext(SessionServiceContext);
  const config = useSyncExternalStore(recetteConfigStore.subscribe, recetteConfigStore.get, recetteConfigStore.get);
  const journalVersion = useSyncExternalStore(
    (listener) => gpsSpikeRuntime.journal.subscribe(listener),
    () => gpsSpikeRuntime.journal.entries().length + gpsSpikeRuntime.journal.droppedCount() * 100_000,
  );
  const [sessions, setSessions] = useState<readonly { readonly id: string; readonly name: string }[]>([]);
  const [exercises, setExercises] = useState<readonly ExerciseRow[]>([]);
  const [drafts, setDrafts] = useState<Readonly<Record<string, Draft>>>({});
  const [settingsDraft, setSettingsDraft] = useState<Readonly<Record<string, string>>>(() =>
    Object.fromEntries(Object.entries(config.settings).map(([key, value]) => [key, String(value)])),
  );
  const [message, setMessage] = useState<string | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (sessionService === null) return;
    void sessionService.listActiveSessions().then((list) => setSessions(list.map((item) => ({ id: item.id, name: item.name }))));
  }, [sessionService]);

  useEffect(() => {
    const sessionId = config.sessionId;
    if (sessionService === null || sessionId === null) return;
    let cancelled = false;
    void sessionService.getSessionForConsultation(sessionId).then((session) => {
      if (cancelled) return;
      if (session === null) {
        setExercises([]);
        return;
      }
      const plan = compileExecutablePlan(createSessionSnapshot(session));
      const carried = new Set(Object.values(plan.circuits ?? {}).flatMap((circuit) => (circuit.carrier === null ? [] : circuit.exerciseIds)));
      setExercises(Object.values(plan.exercises).map((exercise) => ({ id: exercise.id, name: exercise.name, mode: exercise.mode, carriedByFormat: carried.has(exercise.id) })));
    });
    return () => {
      cancelled = true;
    };
  }, [config.sessionId, sessionService]);

  const controller = gpsSpikeRuntime.current();
  const permission = controller?.permissionState() ?? null;
  const summaries = controller?.summaries() ?? [];

  const applyRoles = () => {
    const roles: Record<string, ExerciseRole> = {};
    const problems: string[] = [];
    for (const exercise of exercises) {
      const draft = drafts[exercise.id];
      if (draft === undefined || draft.kind === "NONE") continue;
      const objective = draft.value.trim() === "" ? null : distanceObjective(Number(draft.value.replace(",", ".")), draft.unit);
      if (draft.kind === "TARGET") {
        if (!targetAllowed(exercise.mode, exercise.carriedByFormat)) problems.push(`${exercise.name} : Cible refusée (Durée ou Format)`);
        else if (objective === null) problems.push(`${exercise.name} : objectif 1 m – 180 km requis`);
        else roles[exercise.id] = { kind: "TARGET", objective };
      } else if (draft.kind === "COMPLEMENTARY") {
        roles[exercise.id] = { kind: "COMPLEMENTARY", objective };
      } else {
        roles[exercise.id] = { kind: "FAILURE_DECLARED" };
      }
    }
    const settings = { ...DEFAULT_FILTER_SETTINGS };
    for (const key of Object.keys(DEFAULT_FILTER_SETTINGS) as (keyof FilterSettings)[]) {
      const value = Number((settingsDraft[key] ?? "").replace(",", "."));
      if (Number.isFinite(value) && value >= 0) settings[key] = value;
      else problems.push(`${SETTING_LABELS[key]} invalide`);
    }
    recetteConfigStore.update({ roles, settings });
    setMessage(problems.length === 0 ? `Appliqué : ${Object.keys(roles).length} exercice(s) configuré(s).` : problems.join("\n"));
  };

  const exportJournal = () => {
    const header = [
      "KODJO — Spike GPS (Issue #465) — journal sans coordonnées",
      `GPS : ${config.enabled ? "activé" : "désactivé"} · séance de recette : ${config.sessionId ?? "-"}`,
      `Permission : ${permission === null ? "-" : `${permission.foreground}/${permission.background}/précise=${String(permission.precise)}`}`,
      `Seuils : ${JSON.stringify(config.settings)}`,
      `pulse : ${gpsSpikeSignalRecorder.pulses} appels, ${gpsSpikeSignalRecorder.pulseGaps} écarts > 1,5 s, max ${gpsSpikeSignalRecorder.maxPulseGapMs} ms`,
      `Rappels orphelins : ${gpsSpikeRuntime.orphanCount()}`,
      ...summaries.map((step) => `ÉTAPE ${step.target} rôle=${step.role}${step.downgradedFrom === null ? "" : `(${step.downgradedFrom})`} objectif=${step.objectiveM ?? "-"} m mesure=${step.counter.meters.toFixed(1)} m complet=${String(step.counter.complete)} incomplet=${step.counter.incomplete.join(",") || "-"} acceptés=${step.counter.accepted} sousPas=${step.counter.belowStep} rejets=${JSON.stringify(step.counter.rejected)} premiersPoints=${step.counter.firstFixDelaysMs.join(",") || "-"} ms écartMax=${step.counter.maxGapMs} ms précisionMédiane=${step.counter.medianAccuracyM ?? "-"} franchissement=${step.counter.crossing === null ? "-" : `${new Date(step.counter.crossing.atMs).toISOString()}/${new Date(step.counter.crossing.receivedAtMs).toISOString()}`} NEXT=${step.next === null ? "-" : `${step.next.outcome}${step.next.reason === null ? "" : `(${step.next.reason})`} demandé ${new Date(step.next.requestedAtMs).toISOString()} répondu ${new Date(step.next.answeredAtMs).toISOString()}`}`),
      "",
    ];
    void Share.share({ message: gpsSpikeRuntime.journal.toText(header) });
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingTop: insets.top + spacing[16], paddingBottom: insets.bottom + spacing[32], paddingHorizontal: spacing[16], gap: spacing[16] }} testID="gps-diagnostic">
      <Text style={styles.title}>Spike GPS — diagnostic (Issue #465)</Text>

      <Section title="Permissions">
        <Text style={styles.caption} testID="gps-permission">
          {permission === null ? "Non lue (lue au démarrage du suivi)" : `Premier plan : ${permission.foreground} · Arrière-plan : ${permission.background} · Précise : ${String(permission.precise)}`}
        </Text>
        <Button label="Autoriser pendant l'utilisation" onPress={() => void requestLocationPermissions(false)} />
        <Button label="Autoriser aussi en arrière-plan (Toujours)" onPress={() => void requestLocationPermissions(true)} />
      </Section>

      <Section title="Réglage GPS de la séance (simulation)">
        <View style={styles.row}>
          <Text style={styles.label}>GPS pour la séance de recette</Text>
          <Switch value={config.enabled} onValueChange={(enabled) => recetteConfigStore.update({ enabled })} testID="gps-enabled" />
        </View>
        {sessions.map((session) => (
          <Pressable
            key={session.id}
            onPress={() => recetteConfigStore.update({ sessionId: session.id, roles: {} })}
            accessibilityRole="button"
            style={[styles.choice, config.sessionId === session.id && styles.choiceOn]}
          >
            <Text style={styles.label}>{session.name}</Text>
          </Pressable>
        ))}
      </Section>

      {config.sessionId !== null ? (
        <Section title="Exercices et rôles">
          {exercises.map((exercise) => {
            const draft = drafts[exercise.id] ?? { kind: "NONE" as RoleKind, value: "", unit: "m" as DistanceUnit };
            const set = (patch: Partial<Draft>) => setDrafts((all) => ({ ...all, [exercise.id]: { ...draft, ...patch } }));
            const applied = config.roles[exercise.id];
            return (
              <View key={exercise.id} style={styles.card}>
                <Text style={styles.label}>
                  {exercise.name} · {exercise.mode ?? "-"}
                  {exercise.carriedByFormat ? " · Format" : ""} · appliqué : {applied === undefined ? "Aucun" : ROLE_LABELS[applied.kind]}
                </Text>
                <View style={styles.wrap}>
                  {ROLE_ORDER.map((kind) => (
                    <Pressable key={kind} onPress={() => set({ kind })} style={[styles.choice, draft.kind === kind && styles.choiceOn]} accessibilityRole="button">
                      <Text style={styles.small}>{ROLE_LABELS[kind]}</Text>
                    </Pressable>
                  ))}
                </View>
                {draft.kind === "TARGET" || draft.kind === "COMPLEMENTARY" ? (
                  <View style={styles.wrap}>
                    <TextInput value={draft.value} onChangeText={(value) => set({ value })} keyboardType="decimal-pad" placeholder="Objectif" style={styles.input} />
                    {DISTANCE_UNITS.map((unit) => (
                      <Pressable key={unit} onPress={() => set({ unit })} style={[styles.choice, draft.unit === unit && styles.choiceOn]} accessibilityRole="button">
                        <Text style={styles.small}>{unit}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
        </Section>
      ) : null}

      <Section title="Seuils (hypothèses de recette)">
        {(Object.keys(DEFAULT_FILTER_SETTINGS) as (keyof FilterSettings)[]).map((key) => (
          <View key={key} style={styles.row}>
            <Text style={styles.small}>{SETTING_LABELS[key]}</Text>
            <TextInput value={settingsDraft[key] ?? ""} onChangeText={(value) => setSettingsDraft((all) => ({ ...all, [key]: value }))} keyboardType="decimal-pad" style={styles.input} />
          </View>
        ))}
        <Button label="Appliquer rôles et seuils" onPress={applyRoles} />
        {message !== null ? <Text style={styles.caption}>{message}</Text> : null}
      </Section>

      <Section title="Mesure en direct">
        <Text style={styles.caption}>Suivi : {controller?.isTracking() === true ? "actif" : "arrêté"} · journal : {journalVersion % 100_000} entrées</Text>
        {summaries.map((step) => (
          <Text key={step.target} style={styles.small}>
            {step.target} · {step.role} · {step.counter.meters.toFixed(1)} m{step.objectiveM === null ? "" : ` / ${step.objectiveM} m`} · {step.counter.complete ? "complet" : `incomplet (${step.counter.incomplete.join(", ")})`}
            {step.next === null ? "" : ` · NEXT ${step.next.outcome}`}
          </Text>
        ))}
      </Section>

      <Section title="Journal (sans coordonnées)">
        <Button label="Exporter le journal" onPress={exportJournal} />
        <Button label="Vider le journal" onPress={() => gpsSpikeRuntime.journal.clear()} />
      </Section>

      <Button label="Retour" onPress={() => router.back()} />
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Button({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.button}>
      <Text style={styles.buttonLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  title: { ...type.button, fontSize: 20, lineHeight: 24, color: colors.textPrimary },
  section: { gap: spacing[8] },
  sectionTitle: { ...type.button, color: colors.textPrimary },
  caption: { color: colors.textSecondary },
  label: { color: colors.textPrimary },
  small: { color: colors.textPrimary, fontSize: 13 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing[8] },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing[8], alignItems: "center" },
  card: { gap: spacing[8], padding: spacing[8], borderRadius: 8, backgroundColor: "#F0F1F5" },
  choice: { paddingHorizontal: spacing[8], paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: "#B4B9C4" },
  choiceOn: { borderColor: colors.primary, backgroundColor: "#E8ECFB" },
  input: { minWidth: 90, borderWidth: 1, borderColor: "#B4B9C4", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 6, color: colors.textPrimary },
  button: { paddingVertical: 10, paddingHorizontal: spacing[16], borderRadius: 8, backgroundColor: colors.primary, alignSelf: "flex-start" },
  buttonLabel: { ...type.button, color: colors.background },
});
