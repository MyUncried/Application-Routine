const base = require('./app.json');

const isDevelopmentVariant = process.env.APP_VARIANT === 'development';

// Variante de développement « Routine BMAD » (expérimentation PRE-4 BMAD,
// décision de Hermann du 2026-10-17) : application distincte de
// « Routine Dev », installée à côté d'elle, avec ses propres données.
// Identifiant iOS, nom, icône et schéma de lien distincts ; le schéma
// généré `exp+routine` du dev client n'est pas ajouté, pour qu'aucun lien
// ne puisse ouvrir l'une à la place de l'autre.
const isBmadVariant = process.env.APP_VARIANT === 'bmad';

// Variante temporaire « Routine Catalogue » (décision de Hermann du
// 2026-11-09 : recette du chargement des 60 mouvements pilotes) : application
// distincte, installée à côté des autres, avec sa propre base SQLite.
// Identifiant iOS et schéma de lien distincts ; mises à jour OTA désactivées
// (bundle embarqué uniquement) pour qu'aucune publication sur un canal ne
// l'atteigne ni qu'elle n'en consomme une.
const isCatalogueVariant = process.env.APP_VARIANT === 'catalogue';

// Variante expérimentale « Routine GPS » (Issue #465, spike Distance / GPS,
// PLAN_APPROVED du 05/12/2026) : application distincte, installée à côté des
// autres, avec sa propre base SQLite. Seule variante qui déclare la
// localisation (textes de permission, `UIBackgroundModes` location) ; OTA
// désactivées ; `extra.gpsSpike` active le diagnostic et le pont GPS, inertes
// ailleurs. Branche `spike/distance-gps-20261204` uniquement.
const isGpsSpikeVariant = process.env.APP_VARIANT === 'gps-spike';

function variantConfig() {
  if (isGpsSpikeVariant) {
    return {
      ...base.expo,
      name: 'Routine GPS',
      scheme: 'routine-gps',
      updates: { ...base.expo.updates, enabled: false },
      ios: {
        ...base.expo.ios,
        bundleIdentifier: 'com.ankusha.kodjo.gpsspike',
      },
      android: { ...base.expo.android, package: 'com.ankusha.kodjo.gpsspike' },
      extra: { ...base.expo.extra, gpsSpike: true },
      plugins: [
        ...base.expo.plugins,
        ['expo-dev-client', { addGeneratedScheme: false }],
        [
          'expo-location',
          {
            locationWhenInUsePermission:
              'Routine GPS mesure la distance parcourue pendant les séries de la séance de recette (prototype). Aucune position n’est enregistrée.',
            locationAlwaysAndWhenInUsePermission:
              'Routine GPS continue de mesurer la distance écran verrouillé pendant la séance de recette (prototype). Aucune position n’est enregistrée.',
            locationAlwaysPermission: false,
            motionUsagePermission: false,
            isIosBackgroundLocationEnabled: true,
            isAndroidBackgroundLocationEnabled: true,
          },
        ],
      ],
    };
  }
  if (isCatalogueVariant) {
    return {
      ...base.expo,
      name: 'Routine Catalogue',
      scheme: 'routine-catalogue',
      updates: { ...base.expo.updates, enabled: false },
      ios: {
        ...base.expo.ios,
        bundleIdentifier: 'com.ankusha.kodjo.catalogue',
      },
      // T1 Compte : identifiant Android identique à l'identifiant iOS (Hermann, 25/11/2026).
      android: { ...base.expo.android, package: 'com.ankusha.kodjo.catalogue' },
      plugins: [...base.expo.plugins, ['expo-dev-client', { addGeneratedScheme: false }]],
    };
  }
  if (isBmadVariant) {
    return {
      ...base.expo,
      name: 'Routine BMAD',
      scheme: 'routine-bmad',
      ios: {
        ...base.expo.ios,
        icon: './assets/variants/bmad/icon.png',
        bundleIdentifier: 'com.ankusha.kodjo.bmad',
      },
      android: { ...base.expo.android, package: 'com.ankusha.kodjo.bmad' },
      plugins: [...base.expo.plugins, ['expo-dev-client', { addGeneratedScheme: false }]],
    };
  }
  return {
    ...base.expo,
    name: isDevelopmentVariant ? 'Routine Dev' : 'Routine',
    ios: {
      ...base.expo.ios,
      bundleIdentifier: isDevelopmentVariant ? 'com.ankusha.kodjo.dev' : 'com.ankusha.kodjo',
    },
    android: { ...base.expo.android, package: isDevelopmentVariant ? 'com.ankusha.kodjo.dev' : 'com.ankusha.kodjo' },
  };
}

// Rappels de la planification : notifications LOCALES seulement (aucun
// serveur de push). Le plugin d'expo-notifications ajoute toujours le droit
// `aps-environment`, absent des profils de signature des variantes : la
// build échoue. On le retire ; les notifications locales n'en ont pas besoin.
const { withEntitlementsPlist } = require('expo/config-plugins');
const withoutPushEntitlement = (config) =>
  withEntitlementsPlist(config, (mod) => {
    delete mod.modResults['aps-environment'];
    return mod;
  });

// Spike GPS (Issue #465) : `expo-location` / `expo-task-manager` installés, leurs
// plugins sont appliqués automatiquement à toute variante (textes de
// localisation, `UIBackgroundModes` fetch, permissions Android ; le manifeste
// de la bibliothèque déclare aussi la localisation Android). Hors variante
// « Routine GPS », on rétablit la configuration native d'avant le spike :
// iOS — clés retirées ; Android — permissions bloquées (`blockedPermissions`,
// retrait à la fusion des manifestes). Contrôle `expo config --type introspect`
// des cinq variantes : rapport de mission.
const { withInfoPlist } = require('expo/config-plugins');
const LOCATION_PLIST_KEYS = [
  'NSLocationAlwaysAndWhenInUseUsageDescription',
  'NSLocationAlwaysUsageDescription',
  'NSLocationWhenInUseUsageDescription',
  'NSMotionUsageDescription',
];
const LOCATION_ANDROID_PERMISSIONS = [
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.ACCESS_FINE_LOCATION',
  'android.permission.ACCESS_BACKGROUND_LOCATION',
  'android.permission.FOREGROUND_SERVICE_LOCATION',
];
const withoutGpsSpikeNative = (config) => {
  config = withInfoPlist(config, (mod) => {
    for (const key of LOCATION_PLIST_KEYS) delete mod.modResults[key];
    if (Array.isArray(mod.modResults.UIBackgroundModes)) {
      mod.modResults.UIBackgroundModes = mod.modResults.UIBackgroundModes.filter((value) => value !== 'fetch' && value !== 'location');
    }
    return mod;
  });
  return config;
};

const variant = variantConfig();
const expo = isGpsSpikeVariant
  ? variant
  : { ...variant, android: { ...variant.android, blockedPermissions: [...(variant.android?.blockedPermissions ?? []), ...LOCATION_ANDROID_PERMISSIONS] } };
module.exports = {
  ...base,
  expo: { ...expo, plugins: [withoutPushEntitlement, 'expo-notifications', ...(expo.plugins ?? []), ...(isGpsSpikeVariant ? [] : [withoutGpsSpikeNative])] },
};
