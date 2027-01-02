import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.remontservice.launcher",
  appName: "Remont Service Launcher",
  webDir: ".vercel/output/static",
  server: {
    androidScheme: "https",
  },
};

export default config;
