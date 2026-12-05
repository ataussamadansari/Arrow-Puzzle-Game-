import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.arrowescape.puzzle',
  appName: 'Arrow Escape',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0086E6',
      overlaysWebView: false,
    },
    AdMob: {
      requestTrackingAuthorization: true,
    },
  },
};

export default config;
