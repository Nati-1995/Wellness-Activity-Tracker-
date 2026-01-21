import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cenproject.infrastructure',
  appName: 'CEN Infrastructure',
  webDir: 'dist/mstarter-app/browser',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#c41230'
    }
  }
};

export default config;

// wellness-sync-u28sey
