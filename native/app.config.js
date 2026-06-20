// .envファイルを読み込む
// require('dotenv').config()

module.exports = {
  expo: {
    name: 'create-expo-app',
    slug: 'create-expo-app',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: 'myapp',
    userInterfaceStyle: 'automatic',
    newArchEnabled: true,
    splash: {
      image: './assets/images/splash.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff'
    },
    assetBundlePatterns: ['**/*'],
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.iftech.createexpoapp',
      infoPlist: {
        NSUserNotificationUsageDescription:
          'This app uses notifications to keep you updated with important information and messages.',
        NSLocationWhenInUseUsageDescription:
          'このアプリは現在地を表示するために位置情報を使用します。',
        NSLocationAlwaysAndWhenInUseUsageDescription:
          'このアプリはバックグラウンドでも位置情報を追跡し、リアルタイムで共有します。',
        UIBackgroundModes: ['location', 'fetch'],
        ITSAppUsesNonExemptEncryption: false,
        // 開発環境でのHTTP/HTTPS接続を許可（App Transport Security）
        NSAppTransportSecurity: {
          NSAllowsArbitraryLoads: true,
          NSExceptionDomains: {
            localhost: {
              NSExceptionAllowsInsecureHTTPLoads: true,
              NSIncludesSubdomains: true,
              NSExceptionRequiresForwardSecrecy: false,
              NSExceptionMinimumTLSVersion: 'TLSv1.0'
            },
            '192.168.1.146': {
              NSExceptionAllowsInsecureHTTPLoads: true,
              NSIncludesSubdomains: true,
              NSExceptionRequiresForwardSecrecy: false,
              NSExceptionMinimumTLSVersion: 'TLSv1.0'
            }
          }
        }
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/images/adaptive-icon.png',
        backgroundColor: '#ffffff'
      },
      package: 'com.iftech.createexpoapp',
      permissions: [
        'ACCESS_COARSE_LOCATION',
        'ACCESS_FINE_LOCATION',
        'ACCESS_BACKGROUND_LOCATION',
        'FOREGROUND_SERVICE',
        'FOREGROUND_SERVICE_LOCATION'
      ]
    },
    web: {
      bundler: 'metro',
      output: 'static',
      favicon: './assets/images/favicon.png'
    },
    plugins: [
      'expo-router',
      'expo-font',
      [
        'expo-notifications',
        {
          icon: './assets/images/notification-icon.png',
          color: '#ffffff',
          sounds: ['./assets/sounds/notification.wav']
        }
      ],
      [
        'expo-location',
        {
          locationAlwaysAndWhenInUsePermission:
            'このアプリはバックグラウンドでも位置情報を追跡します。',
          isIosBackgroundLocationEnabled: true,
          isAndroidBackgroundLocationEnabled: true
        }
      ],
      [
        '@sentry/react-native/expo',
        {
          organization: 'if-tech-ae',
          project: 'template-nextjs-rn-native',
          url: 'https://sentry.io/'
        }
      ]
    ],
    experiments: {
      typedRoutes: true
    },
    extra: {
      router: {
        origin: false
      },
      eas: {
        projectId: '769e6dd3-ed97-477f-b984-52ff433e8a1a'
      },
      EXPO_PUBLIC_ORIGIN:
        process.env.EXPO_PUBLIC_ORIGIN || 'http://localhost:3000',
      EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    },
    owner: 'if-tech'
  }
}
