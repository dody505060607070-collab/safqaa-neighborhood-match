import type { CapacitorConfig } from "@capacitor/cli";

// The native app loads the published site, so publishing from Lovable updates the app instantly.
const config: CapacitorConfig = {
  appId: "com.safqa.app",
  appName: "صفقة SAFQA",
  webDir: "public",
  server: { url: "https://build-log-fix-fairy.lovable.app", cleartext: false },
  plugins: {
    SplashScreen: { launchShowDuration: 300, backgroundColor: "#000000", showSpinner: false },
    StatusBar: { style: "DARK", backgroundColor: "#000000" },
  },
};
export default config;
