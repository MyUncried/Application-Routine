import Constants from "expo-constants";

/**
 * Programmes de démonstration (28/12/2026) : bouton du Profil visible seulement dans une variante de développement — Routine BMAD (ou
 * Routine Dev) servie par Metro —, jamais en production. Les variantes se distinguent par leur identifiant iOS (`app.config.js`) : la
 * production est `com.ankusha.kodjo`, et une version distribuée n'est jamais en `__DEV__`.
 */
export const PRODUCTION_BUNDLE_IDENTIFIER = "com.ankusha.kodjo";

export function isDemoProgramsAvailable(
  development: boolean = __DEV__,
  bundleIdentifier: string | null = Constants.expoConfig?.ios?.bundleIdentifier ?? null,
): boolean {
  return development && bundleIdentifier !== null && bundleIdentifier !== PRODUCTION_BUNDLE_IDENTIFIER;
}
