import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.abilityhire.app",
  appName: "AbilityHire",
  webDir: "dist",
  server: { androidScheme: "https" },
  ios: { contentInset: "never" },
};

export default config;
