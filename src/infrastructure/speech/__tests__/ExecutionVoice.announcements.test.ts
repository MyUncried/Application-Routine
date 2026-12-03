import { describe, expect, it, jest } from "@jest/globals";

import { ExecutionVoice, voiceAnnouncements } from "../ExecutionVoice";

/**
 * Média de l'écran d'exécution (02/12/2026, CONCEPTION-EXECUTION-MEDIA § 6) : signal de début et de fin d'annonce vocale, qui
 * permet d'abaisser le volume de la vidéo pendant l'annonce.
 *
 * Limite : sous Jest, `import("expo-speech")` (import dynamique d'`ExecutionVoice`, inchangé) n'est pas exécutable sans
 * `--experimental-vm-modules` ; la parole elle-même (début juste avant \`Speech.speak\`, fin sur onDone / onError / onStopped)
 * est vérifiée sur iPhone. On vérifie ici le contrat du signal et ses replis : échec natif et interruption rendent le volume.
 */

jest.mock("expo", () => ({ requireOptionalNativeModule: () => ({}) }));
jest.mock("expo-audio", () => ({ setAudioModeAsync: async () => undefined, setIsAudioActiveAsync: async () => undefined }));

describe("ExecutionVoice — signal début / fin d'annonce", () => {
  it("abonnement et désabonnement ; aucune annonce : pas de parole", () => {
    const events: boolean[] = [];
    const unsubscribe = voiceAnnouncements.subscribe((speaking) => events.push(speaking));
    expect(voiceAnnouncements.isSpeaking()).toBe(false);
    unsubscribe();
    expect(events).toEqual([]);
  });

  it("annonce en échec natif : aucun signal de parole resté actif (le volume de la vidéo n'est jamais laissé abaissé)", async () => {
    const events: boolean[] = [];
    const unsubscribe = voiceAnnouncements.subscribe((speaking) => events.push(speaking));
    new ExecutionVoice().say("Gainage");
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(voiceAnnouncements.isSpeaking()).toBe(false);
    expect(events).not.toContain(true);
    unsubscribe();
  });

  it("interruption (Pause) : fin d'annonce, texte interrompu rendu comme avant", () => {
    const voice = new ExecutionVoice();
    expect(voice.interrupt()).toBeNull();
    expect(voiceAnnouncements.isSpeaking()).toBe(false);
  });
});
