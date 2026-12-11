import { describe, expect, it, jest } from "@jest/globals";

/**
 * Spike Distance / GPS (Issue #465, R1, compléments de qualification) — configuration Expo des cinq variantes : seule
 * « Routine GPS » déclare la localisation (textes de permission, `UIBackgroundModes` location, permissions Android) et
 * `extra.gpsSpike` ; les quatre autres bloquent les permissions de localisation et retirent les clés ajoutées par les plugins
 * automatiques. Contrôle complet du rendu natif : `expo config --type introspect` (rapport de mission).
 */
type ExpoConfig = {
  name: string;
  scheme?: string;
  ios: { bundleIdentifier: string };
  android: { package: string; blockedPermissions?: string[] };
  extra?: { gpsSpike?: boolean };
  updates?: { enabled?: boolean };
  plugins: unknown[];
};

function configFor(variant: string | undefined): ExpoConfig {
  const previous = process.env.APP_VARIANT;
  if (variant === undefined) delete process.env.APP_VARIANT;
  else process.env.APP_VARIANT = variant;
  let expo: ExpoConfig | undefined;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    expo = (require("../../../../app.config.js") as { expo: ExpoConfig }).expo;
  });
  if (previous === undefined) delete process.env.APP_VARIANT;
  else process.env.APP_VARIANT = previous;
  return expo!;
}

const pluginNames = (config: ExpoConfig) => config.plugins.map((plugin) => (Array.isArray(plugin) ? plugin[0] : typeof plugin === "function" ? plugin.name : plugin));

describe("Spike GPS — cinq variantes de configuration", () => {
  it.each([
    [undefined, "Routine", "com.ankusha.kodjo"],
    ["development", "Routine Dev", "com.ankusha.kodjo.dev"],
    ["bmad", "Routine BMAD", "com.ankusha.kodjo.bmad"],
    ["catalogue", "Routine Catalogue", "com.ankusha.kodjo.catalogue"],
  ])("variante %s : identité inchangée, aucune localisation déclarée, permissions de localisation bloquées", (variant, name, bundle) => {
    const config = configFor(variant);
    expect(config.name).toBe(name);
    expect(config.ios.bundleIdentifier).toBe(bundle);
    expect(config.extra?.gpsSpike).toBeUndefined();
    expect(pluginNames(config)).not.toContain("expo-location");
    expect(pluginNames(config)).toContain("withoutGpsSpikeNative");
    expect(config.android.blockedPermissions).toEqual(expect.arrayContaining(["android.permission.ACCESS_FINE_LOCATION", "android.permission.ACCESS_BACKGROUND_LOCATION"]));
  });

  it("variante gps-spike : application distincte, OTA désactivées, localisation en arrière-plan, schéma du dev client non généré", () => {
    const config = configFor("gps-spike");
    expect(config.name).toBe("Routine GPS");
    expect(config.scheme).toBe("routine-gps");
    expect(config.ios.bundleIdentifier).toBe("com.ankusha.kodjo.gpsspike");
    expect(config.android.package).toBe("com.ankusha.kodjo.gpsspike");
    expect(config.updates?.enabled).toBe(false);
    expect(config.extra?.gpsSpike).toBe(true);
    expect(config.android.blockedPermissions).toBeUndefined();
    const location = config.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === "expo-location") as [string, Record<string, unknown>];
    expect(location[1]).toMatchObject({ isIosBackgroundLocationEnabled: true, locationAlwaysPermission: false, motionUsagePermission: false });
    expect(config.plugins).toContainEqual(["expo-dev-client", { addGeneratedScheme: false }]);
    expect(pluginNames(config)).not.toContain("withoutGpsSpikeNative");
  });
});
