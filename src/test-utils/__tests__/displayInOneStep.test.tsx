import { act, render } from "@testing-library/react-native";
import { describe, expect, it } from "@jest/globals";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";

/**
 * Outil commun de la règle « Affichage en un temps » (Hermann, 27/12/2026 : « Ne peux tu pas appliquer des principes d'affichage et des
 * tests automatiques sur ce sujet ? ») : il doit détecter chaque forme d'affichage en plusieurs temps, et accepter un affichage en un temps.
 */

/** Réponse libérée à la main. */
function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

async function nextTask() {
  await act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });
}

/** Écran à deux lectures : titre et détail ; `together` : rien n'est montré avant les deux. */
function TwoReads({ title, detail, together, provisional }: { readonly title: Promise<string>; readonly detail: Promise<string>; readonly together: boolean; readonly provisional?: boolean }) {
  const [shownTitle, setTitle] = useState<string | null>(null);
  const [shownDetail, setDetail] = useState<string | null>(null);
  useEffect(() => {
    void title.then(setTitle);
    void detail.then(setDetail);
  }, [title, detail]);
  if (together && (shownTitle === null || shownDetail === null)) return <View testID="shell" />;
  return (
    <View>
      {shownTitle === null ? null : <Text testID="title">{shownTitle}</Text>}
      {shownDetail === null ? (provisional === true ? <Text testID="provisional">Modifiable</Text> : null) : <Text testID="detail">{shownDetail}</Text>}
    </View>
  );
}

describe("expectDisplayedInOneStep", () => {
  it("relève chaque rendu, même entre deux lectures arrivées dans des tâches distinctes, et refuse un contenu partiel puis complété", async () => {
    const title = deferred<string>();
    const detail = deferred<string>();
    const display = recordDisplay();
    render(display.wrap(<TwoReads title={title.promise} detail={detail.promise} together={false} />));
    title.resolve("Programme");
    await nextTask();
    detail.resolve("Routines");
    await nextTask();
    expect(display.frames.length).toBeGreaterThanOrEqual(3);
    expect(() => expectDisplayedInOneStep(display, { final: [{ testID: "title" }, "Routines"] })).toThrow(/premier rendu non vide incomplet[\s\S]*Routines/);
  });

  it("accepte un écran vide puis complet en une fois (lecture réelle)", async () => {
    const title = deferred<string>();
    const detail = deferred<string>();
    const display = recordDisplay();
    render(display.wrap(<TwoReads title={title.promise} detail={detail.promise} together />));
    title.resolve("Programme");
    await nextTask();
    detail.resolve("Routines");
    await nextTask();
    expectDisplayedInOneStep(display, { final: [{ testID: "title" }, { testID: "detail" }, "Programme", /^Rout/] });
    // Mais pas en cache chaud : un rendu vide précède le contenu.
    expect(() => expectDisplayedInOneStep(display, { final: ["Programme"], warm: true })).toThrow(/cache chaud/);
  });

  it("cache chaud : le premier rendu est déjà l'état final", async () => {
    const display = recordDisplay();
    render(display.wrap(<TwoReads title={Promise.resolve("x")} detail={Promise.resolve("y")} together={false} />));
    await nextTask();
    // Le premier rendu (avant toute lecture) n'affiche rien : refusé en cache chaud.
    expect(() => expectDisplayedInOneStep(display, { final: [{ testID: "title" }], warm: true })).toThrow();
    function Ready() {
      return (
        <View>
          <Text testID="title">Programme</Text>
        </View>
      );
    }
    const warm = recordDisplay();
    render(warm.wrap(<Ready />));
    expectDisplayedInOneStep(warm, { final: [{ testID: "title" }, "Programme"], warm: true });
  });

  it("refuse un marqueur interdit (état provisoire), même affiché un seul rendu", async () => {
    const title = deferred<string>();
    const detail = deferred<string>();
    const display = recordDisplay();
    render(display.wrap(<TwoReads title={title.promise} detail={detail.promise} together={false} provisional />));
    title.resolve("Programme");
    await nextTask();
    detail.resolve("Routines");
    await nextTask();
    expect(() => expectDisplayedInOneStep(display, { final: [{ testID: "title" }], forbidden: [{ testID: "provisional" }, "Modifiable"] })).toThrow(/marqueur interdit/);
  });

  it("refuse un contenu affiché puis retiré (rendu suivant incomplet)", async () => {
    function Flicker() {
      const [step, setStep] = useState(0);
      useEffect(() => {
        void Promise.resolve().then(() => setStep(1));
      }, []);
      useEffect(() => {
        if (step === 1) setImmediate(() => setStep(2));
      }, [step]);
      return <View>{step === 1 ? <Text>Provisoire</Text> : <Text testID="final">Final</Text>}</View>;
    }
    const display = recordDisplay();
    render(display.wrap(<Flicker />));
    await nextTask();
    await nextTask();
    expect(() => expectDisplayedInOneStep(display, { final: [{ testID: "final" }] })).toThrow(/rendu suivant incomplet/);
  });

  it("région de contenu : le cadre permanent (onglets, en-tête de tableau) affiché avant les données n'est pas examiné", async () => {
    const rows = deferred<string>();
    function Framed() {
      const [row, setRow] = useState<string | null>(null);
      useEffect(() => {
        void rows.promise.then(setRow);
      }, []);
      return (
        <View>
          <Text>Onglets</Text>
          <View testID="region">
            <View testID="header">
              <Text>Lun</Text>
            </View>
            {row === null ? null : <Text testID="row">{row}</Text>}
          </View>
        </View>
      );
    }
    const display = recordDisplay();
    render(display.wrap(<Framed />));
    await nextTask();
    rows.resolve("Pont");
    await nextTask();
    // Écran entier : onglets et en-tête d'abord, ligne ensuite — refusé ; région seule, en-tête exclu : un seul temps.
    expect(() => expectDisplayedInOneStep(display, { final: ["Pont"] })).toThrow(/premier rendu non vide incomplet/);
    expect(() => expectDisplayedInOneStep(display, { final: ["Pont"], within: "region" })).toThrow(/premier rendu non vide incomplet/);
    expectDisplayedInOneStep(display, { final: ["Pont", { testID: "row" }], within: "region", except: ["header"] });
  });

  it("signale un enregistrement sans rendu (élément non enveloppé)", () => {
    const display = recordDisplay();
    render(<View />);
    expect(() => expectDisplayedInOneStep(display, { final: [] })).toThrow(/aucun rendu/);
  });
});
