import { defineConfig } from "@prisma/config";

export default defineConfig({
  // @ts-ignore
  skills: {
    agents: ["claude", "cursor", "agents", "devin"],
  },
});
