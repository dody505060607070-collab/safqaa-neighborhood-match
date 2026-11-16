import type { CapacitorConfig } from "@capacitor/cli";

// The native app loads the published site, so publishing from Lovable updates the app instantly.
const config: CapacitorConfig = {
  appId: "com.safqa.app",
  appName: "صفقة SAFQA",
  webDir: "public",
  server: { url: "https://safqaa.lovable.app", cleartext: false },
  plugins: {
    SplashScreen: { launchShowDuration: 300, backgroundColor: "#1A1917", showSpinner: false },
    StatusBar: { style: "DARK", backgroundColor: "#1A1917" },
  },
};
export default config;
