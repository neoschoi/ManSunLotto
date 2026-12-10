// capacitor.config.ts
// [Agent-Hybrid-Packager] Capacitor 하이브리드 모바일 빌드 설정

export interface CapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  bundledWebRuntime?: boolean;
  server?: {
    androidScheme?: string;
    url?: string;
    cleartext?: boolean;
  };
  plugins?: {
    SplashScreen?: {
      launchShowDuration?: number;
      backgroundColor?: string;
    };
  };
}

const config: CapacitorConfig = {
  appId: 'com.mansunlotto.app',
  appName: 'malcha lotto',
  webDir: 'out',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#0B0F19',
    },
  },
};

export default config;
