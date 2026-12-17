/* eslint-env node */

/**
 * CivicEye Expo Configuration
 *
 * Optional Google Maps API keys can be stored in:
 *
 * .env
 *
 * EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY=your_key
 * EXPO_PUBLIC_GOOGLE_MAPS_IOS_KEY=your_key
 */

module.exports = () => {
  const androidKey =
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY ?? '';

  const iosKey =
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_IOS_KEY ?? '';

  return {
    name: 'MyNewApp',
    slug: 'MyNewApp',
    version: '1.0.0',

    orientation: 'portrait',

    icon: './assets/images/icon.png',

    scheme: 'mynewapp',

    userInterfaceStyle: 'automatic',

    // ─────────────────────────────────────
    // iOS
    // ─────────────────────────────────────

    ios: {
      supportsTablet: true,

      bundleIdentifier: 'com.civiceye.app',

      config: {
        googleMapsApiKey: iosKey,
      },
    },

    // ─────────────────────────────────────
    // Android
    // ─────────────────────────────────────

    android: {
      softwareKeyboardLayoutMode: 'pan',

      package: 'com.civiceye.app',

      predictiveBackGestureEnabled: false,

      adaptiveIcon: {
        backgroundColor: '#E6F4FE',

        foregroundImage:
          './assets/images/android-icon-foreground.png',

        backgroundImage:
          './assets/images/android-icon-background.png',

        monochromeImage:
          './assets/images/android-icon-monochrome.png',
      },

      permissions: [
        'CAMERA',
        'READ_EXTERNAL_STORAGE',
        'WRITE_EXTERNAL_STORAGE',
        'ACCESS_FINE_LOCATION',
        'ACCESS_COARSE_LOCATION',
        'RECEIVE_BOOT_COMPLETED',
        'VIBRATE',
      ],

      config: {
        googleMaps: {
          apiKey: androidKey,
        },
      },
    },

    // ─────────────────────────────────────
    // Web
    // ─────────────────────────────────────

    web: {
      output: 'static',

      favicon:
        './assets/images/favicon.png',
    },

    // ─────────────────────────────────────
    // Expo Plugins
    // ─────────────────────────────────────

    plugins: [
      'expo-router',

      [
        'expo-notifications',
        {
          icon: './assets/images/icon.png',

          color: '#1A2E4A',

          androidMode: 'default',

          androidCollapsedTitle:
            'CivicEye',
        },
      ],

      [
        'expo-location',
        {
          locationAlwaysAndWhenInUsePermission:
            'Allow CivicEye to use your location to attach GPS coordinates to reports.',

          locationWhenInUsePermission:
            'CivicEye needs your location to pin reports on the map and show the correct address.',
        },
      ],

      [
        'expo-splash-screen',
        {
          image:
            './assets/images/splash-icon.png',

          imageWidth: 200,

          resizeMode: 'contain',

          backgroundColor: '#ffffff',

          dark: {
            backgroundColor: '#000000',
          },
        },
      ],

      'expo-secure-store',
    ],

    // ─────────────────────────────────────
    // Experiments
    // ─────────────────────────────────────

    experiments: {
      typedRoutes: true,
    },
  };
};