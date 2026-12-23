import {
  emomWindowMsOf,
  type AmrapScopeConfig,
  type ChildSpec,
  type DeathByScopeConfig,
  type EmomScopeConfig,
  type ExecutablePlan,
  type ForTimeScopeConfig,
  type LeafSpec,
  type ScopeSpec,
} from "../plan";

/**
 * Lot « Format objet », étape 3 — « déroulé » d'un plan pour les tests : suite de ce que joue le moteur (étapes, durées, cibles,
 * exercices, compteurs ; portées et leurs fenêtres, blocs et buy-in), sans les clés d'identité. Deux plans de même déroulé jouent
 * la même séance.
 */
export function deroule(plan: ExecutablePlan): readonly string[] {
  const rows: string[] = [];
  const contextOf = (leaf: LeafSpec) => {
    const cycle = leaf.context?.cycle ?? null;
    const circuit = leaf.context?.circuit ?? null;
    return `${cycle === null ? "" : `cy${cycle.repetition}/${cycle.count}`}${circuit === null ? "" : ` ci:${circuit.id}#${circuit.tour}/${circuit.count}`}`;
  };
  const leafRow = (leaf: LeafSpec, depth: number) =>
    rows.push(
      `${"  ".repeat(depth)}${leaf.kind} ${leaf.exerciseId ?? ""} s${leaf.series ?? "-"} ${leaf.side ?? ""} ${leaf.end} ${leaf.plannedMs ?? "-"} ${leaf.target === undefined ? "" : JSON.stringify(leaf.target)}${leaf.phasesSilenced === true ? " silenced" : ""} [${contextOf(leaf)}]`,
    );
  const scopeRow = (scope: ScopeSpec, depth: number) => {
    const pad = "  ".repeat(depth);
    switch (scope.pilot) {
      case "FOR_TIME": {
        const config = scope.config as ForTimeScopeConfig;
        rows.push(`${pad}FOR_TIME ${config.elementKind} cap=${config.capMs}`);
        break;
      }
      case "EMOM": {
        const config = scope.config as EmomScopeConfig;
        rows.push(`${pad}EMOM ${config.elementKind} ${config.windows.map((window, index) => `${window.number}:${emomWindowMsOf(config, index)}`).join(",")}`);
        break;
      }
      case "AMRAP": {
        const config = scope.config as AmrapScopeConfig;
        rows.push(`${pad}AMRAP ${config.elementKind} ${config.block}/${config.blocks} ${config.blockMs} buyIn=${config.buyIn.length} loop=${config.loop.map((item) => item.increment).join(",")}`);
        break;
      }
      case "DEATH_BY": {
        const config = scope.config as DeathByScopeConfig;
        rows.push(`${pad}DEATH_BY ${config.slots.map((slot) => `${slot.windowMs}[${slot.members.map((member) => `${member.exerciseId}+${member.increment}`).join(",")}]`).join(" ")}`);
        break;
      }
      default:
        rows.push(`${pad}${scope.pilot}`);
    }
    walk((scope.config as { readonly items?: readonly ChildSpec[] }).items ?? [], depth + 1);
  };
  const walk = (items: readonly ChildSpec[], depth: number) => {
    for (const item of items) {
      if (item.type === "LEAF") leafRow(item.leaf, depth);
      else scopeRow(item.scope, depth);
    }
  };
  walk(plan.items, 0);
  return rows;
}

