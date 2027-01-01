import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.pauranicverse.mythology3d',
  appName: 'PauranicVerse',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    AdMob: {
      // Replace with your Play Console AdMob App ID before release
      appIdAndroid: 'ca-app-pub-3940256099942544~3347511713'
    }
  }
};

export default config;
