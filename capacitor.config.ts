import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.jadwaly.plus',
  appName: 'جدولي Plus',
  webDir: 'www',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https'
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_jadwaly',
      iconColor: '#7564dc'
    },
    SplashScreen: {
      launchShowDuration: 1800,
      backgroundColor: '#171b3b',
      showSpinner: false
    },
    StatusBar: {
      backgroundColor: '#171b3b',
      style: 'DARK'
    }
  }
};

export default config;
