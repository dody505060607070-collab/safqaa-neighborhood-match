import type { CapacitorConfig } from "@capacitor/cli";

// The native app loads the published site, so publishing from Lovable updates the app instantly.
// Domain change: set the GitHub repository variable APP_URL (e.g. https://new-domain.com) and push a new
// ios-v*/android-v* tag. Keep the old domain redirecting to the new one so older installed apps keep working.
const APP_URL = (process.env.APP_URL || "https://safqa.website").replace(/\/$/, "");
const config: CapacitorConfig = {
  appId: "com.safqa.app",
  appName: "صفقة SAFQA",
  webDir: "public",
  server: { url: APP_URL, cleartext: false },
  plugins: {
    SplashScreen: { launchShowDuration: 300, backgroundColor: "#1A1917", showSpinner: false },
    PushNotifications: { presentationOptions: ["badge", "sound", "alert"] },
    StatusBar: { style: "DARK", backgroundColor: "#1A1917" },
  },
};
export default config;
