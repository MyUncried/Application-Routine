import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { ProgramCopyDraft } from "@/domain/programs/programCopy";
import { strings } from "@/shared/i18n";
import { FadeText } from "@/shared/ui/Fade";
import { FixedHeader, ScreenShell } from "@/shared/ui/ScreenShell";
import { colors, layout, spacing, type } from "@/shared/ui/tokens";

import { useProgramSummaries } from "./ProgramCatalogue";
import { ProgramCatalogueCard } from "./ProgramCatalogueCard";
import { ProgramCopySheet, type ProgramCopySource } from "./ProgramCopySheet";
import { formatName, useProfileSilhouette } from "./ProgramNewScreen";
import { catalogueCardLabel } from "./programPresentation";
import { useProgramService } from "./ProgramServiceContext";

const t = strings.programs.newProgram;

/**
 * D-704, « Partir d'un de mes programmes » (« Dupliquer un programme existant ») — Hermann, 19/12/2026 : « Liste au format du catalogue
 * des programmes ». Toucher une carte ouvre la fenêtre « Dupliquer le programme » existante (D-696) ; la copie enregistrée, retour au
 * catalogue des programmes [interprétation].
 */
export function ProgramCopySourceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const service = useProgramService();
  const { summaries, failed, reload } = useProgramSummaries(service);
  useEffect(() => reload(), [reload]);
  const today = service.today();
  const silhouette = useProfileSilhouette();
  const [source, setSource] = useState<ProgramCopySource | null>(null);
  const [saving, setSaving] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const ask = (programId: string) => {
    setCopyFailed(false);
    Promise.all([service.getProgram(programId), service.calendarVersions(programId)]).then(
      ([program, versions]) => {
        if (program !== null) setSource({ program, versions });
      },
      (error: unknown) => console.error("Le programme n'a pas pu être lu.", error),
    );
  };
  const confirm = (draft: ProgramCopyDraft) => {
    if (source === null || saving) return;
    setSaving(true);
    setCopyFailed(false);
    service.duplicateProgram(source.program.id, draft).then(
      (result) => {
        setSaving(false);
        if (result.status === "SAVED" || result.status === "NOT_FOUND") {
          setSource(null);
          // Page « Nouveau programme » et cette liste fermées : retour au catalogue, qui se relit au premier plan.
          router.dismiss(2);
        } else setCopyFailed(true);
      },
      (error: unknown) => {
        console.error("Le programme n'a pas pu être dupliqué.", error);
        setSaving(false);
        setCopyFailed(true);
      },
    );
  };
  return (
    <ScreenShell backgroundColor={colors.catalogueProgramsBackground}>
      <FixedHeader title={t.copyTitle} onBack={() => router.back()} backAccessibilityLabel={t.cardCancel} />
      <ScrollView contentContainerStyle={{ paddingTop: spacing[16], paddingBottom: insets.bottom + spacing[24] }} showsVerticalScrollIndicator={false} testID="program-copy-source-list">
        {failed ? (
          <FadeText style={styles.message} testID="program-copy-source-failed">
            {t.copyFailed}
          </FadeText>
        ) : summaries !== null && summaries.length === 0 ? (
          <FadeText style={styles.message} testID="program-copy-source-empty">
            {t.copyEmpty}
          </FadeText>
        ) : null}
        {(summaries ?? []).map((summary) => (
          <View key={summary.program.id} style={styles.item}>
            <Pressable
              onPress={() => ask(summary.program.id)}
              accessibilityRole="button"
              accessibilityLabel={catalogueCardLabel(summary, today, summary.format === null ? null : formatName(summary.format))}
              testID={`program-copy-source-${summary.program.id}`}
            >
              <ProgramCatalogueCard summary={summary} today={today} silhouette={silhouette} />
            </Pressable>
          </View>
        ))}
      </ScrollView>
      <ProgramCopySheet
        source={source}
        today={today}
        saving={saving}
        failed={copyFailed}
        onCancel={() => {
          if (!saving) setSource(null);
        }}
        onConfirm={confirm}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  item: { paddingBottom: spacing[12], paddingHorizontal: layout.screenGutter },
  message: { ...type.supporting, color: colors.textSecondary, paddingHorizontal: layout.screenGutter, marginBottom: spacing[12] },
});
