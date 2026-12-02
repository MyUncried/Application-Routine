import { hasNativeModule, startExecutionAudio } from "@/infrastructure/audio/ExecutionSounds";
import { appLocaleTag } from "@/shared/i18n/locale";

/**
 * Lot PRE-10 son et voix (décision de Hermann du 09/11/2026, recette PRE-10 n° 2, `q-son` ; ch08 « Guidage
 * sonore » ; ch12 §12.11) : annonces vocales dans la langue de l'interface (en français jusqu'au 23/11/2026) par `expo-speech`, dans la session audio de
 * l'application (lecture en mode silencieux). Une nouvelle annonce remplace celle en cours, sans file
 * d'attente qui la retarderait. Un échec natif est ignoré : il n'interrompt jamais l'Exécution ; module
 * natif absent : aucune annonce, sans charger `expo-speech` (voir `ExecutionSounds`).
 *
 * Recette « Son et voix » du 09/11/2026 :
 * - S2 (voix « très robotique ») : la voix française de meilleure qualité installée sur l'appareil est
 *   choisie (Améliorée ou Premium avant la voix par défaut) ;
 * - S2 (début de la première annonce qui « saute ») et S9 (musique non atténuée) : la session audio est
 *   active avant la première annonce. Depuis la décision du 10/11/2026 (« 1.A »), elle reste active et
 *   atténue la musique pendant toute l'Exécution (voir `ExecutionSounds`).
 */
export type VoicePort = {
  readonly say: (text: string) => void;
  readonly prepare?: () => void;
  /**
   * Recette du 12/11/2026 (Hermann, e1e : « L'annonce doit s'arrêter net à la pause, et reprendre au début lorsqu'on
   * recommence l'exercice ») : arrête net l'annonce en cours ou sur le point de partir et rend son texte (`null` sinon).
   */
  readonly interrupt?: () => string | null;
};

/**
 * J1 « Gestion des langues » (23/11/2026, règle 4) : la voix parle la langue de l'interface, avec la région du
 * téléphone quand elle l'accompagne (`fr-FR`, `en-GB`…). [« fr-FR » fixe — remplacé.]
 */
export const EXECUTION_VOICE_LANGUAGE = appLocaleTag;

/** Attente entre l'activation de la session audio et le début de la parole. */
export const VOICE_START_DELAY_MS = 180;

type VoiceInfo = { readonly identifier: string; readonly language: string; readonly quality: string };

const normalized = (language: string) => language.replace("_", "-").toLowerCase();
const rank = (voice: VoiceInfo) => (/premium/i.test(voice.quality) || /premium/i.test(voice.identifier) ? 2 : /enhanced/i.test(voice.quality) ? 1 : 0);
const best = (voices: readonly VoiceInfo[]) => [...voices].sort((a, b) => rank(b) - rank(a))[0]?.identifier ?? null;

/** Voix française préférée : qualité Premium, puis Améliorée, puis toute voix fr-FR ; `null` sinon. */
export function bestFrenchVoice(voices: readonly VoiceInfo[]): string | null {
  return best(voices.filter((voice) => normalized(voice.language) === "fr-fr"));
}

/**
 * J1 (règle 4) : meilleure voix de la langue de l'interface — d'abord celles de la région exacte (`en-GB`), sinon
 * celles de la même langue (`en-US`) ; même classement que `bestFrenchVoice`. `null` : voix par défaut du système.
 */
export function bestVoiceFor(voices: readonly VoiceInfo[], tag: string = EXECUTION_VOICE_LANGUAGE): string | null {
  const exact = voices.filter((voice) => normalized(voice.language) === tag.toLowerCase());
  if (exact.length > 0) return best(exact);
  const language = tag.toLowerCase().split("-")[0];
  return best(voices.filter((voice) => normalized(voice.language).split("-")[0] === language));
}

/**
 * Média de l'écran d'exécution (02/12/2026, CONCEPTION-EXECUTION-MEDIA § 6 : « Lors d'une annonce vocale KODJO, le volume de la
 * vidéo est temporairement abaissé puis restauré après l'annonce ») : signal de début et de fin d'annonce. Il ne change ni le
 * texte prononcé, ni la voix, ni la session audio : il informe seulement ceux qui s'y abonnent (lecteur vidéo de l'Exécution).
 */
export type AnnouncementListener = (speaking: boolean) => void;

const announcementListeners = new Set<AnnouncementListener>();
let announcementSpeaking = false;

function setAnnouncementSpeaking(speaking: boolean): void {
  if (announcementSpeaking === speaking) return;
  announcementSpeaking = speaking;
  for (const listener of [...announcementListeners]) {
    try {
      listener(speaking);
    } catch {
      // Un abonné en échec n'interrompt jamais les annonces.
    }
  }
}

export const voiceAnnouncements = {
  /** Une annonce est en cours de parole. */
  isSpeaking: (): boolean => announcementSpeaking,
  /** Abonnement au début (`true`) et à la fin (`false`) des annonces ; rend la fonction de désabonnement. */
  subscribe(listener: AnnouncementListener): () => void {
    announcementListeners.add(listener);
    return () => {
      announcementListeners.delete(listener);
    };
  },
};

/** Branche de comparaison : accès attendu par la version cloud du média (`5831eb9e`), sur le signal de la recette. */
export function subscribeVoiceSpeaking(listener: AnnouncementListener): () => void {
  return voiceAnnouncements.subscribe(listener);
}

export function isVoiceSpeaking(): boolean {
  return voiceAnnouncements.isSpeaking();
}

export class ExecutionVoice implements VoicePort {
  private voiceId: Promise<string | null> | null = null;
  private generation = 0;
  /** Annonce demandée et pas encore terminée. */
  private current: string | null = null;

  /** Préparation au début de l'Exécution : session audio et choix de la voix, avant la première annonce. */
  prepare(): void {
    if (!hasNativeModule("ExpoSpeech")) return;
    void startExecutionAudio();
    void this.voice().catch(() => null);
  }

  say(text: string): void {
    // Échec natif : pas d'annonce, le signal de fin rend le volume de la vidéo.
    void this.sayAsync(text).catch(() => setAnnouncementSpeaking(false));
  }

  private voice(): Promise<string | null> {
    if (this.voiceId === null) {
      this.voiceId = import("expo-speech").then(async (Speech) => bestVoiceFor(await Speech.getAvailableVoicesAsync()));
    }
    return this.voiceId;
  }

  interrupt(): string | null {
    const text = this.current;
    this.current = null;
    this.generation += 1;
    setAnnouncementSpeaking(false);
    if (hasNativeModule("ExpoSpeech")) void import("expo-speech").then((Speech) => Speech.stop()).catch(() => undefined);
    return text;
  }

  private async sayAsync(text: string): Promise<void> {
    if (!hasNativeModule("ExpoSpeech")) return;
    const generation = ++this.generation;
    this.current = text;
    const done = () => {
      if (generation === this.generation) {
        this.current = null;
        setAnnouncementSpeaking(false);
      }
    };
    const Speech = await import("expo-speech");
    const voice = await this.voice().catch(() => null);
    await Speech.stop();
    await startExecutionAudio();
    // Recette du 10/11/2026 (constat d) : premier mot ou première syllabe coupés ; la parole attend un court
    // instant que la synthèse soit prête.
    await new Promise((resolve) => setTimeout(resolve, VOICE_START_DELAY_MS));
    if (generation !== this.generation) return;
    setAnnouncementSpeaking(true);
    Speech.speak(text, {
      language: EXECUTION_VOICE_LANGUAGE,
      ...(voice === null ? {} : { voice }),
      useApplicationAudioSession: true,
      onDone: done,
      onError: done,
      onStopped: () => {
        if (generation === this.generation) setAnnouncementSpeaking(false);
      },
    });
  }
}
