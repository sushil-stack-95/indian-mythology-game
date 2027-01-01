import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.indianmythology.jatayuskyguardian',
  appName: 'Jatayu: The Sky Guardian',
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
