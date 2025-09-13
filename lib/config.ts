export type AppConfig = {
  databaseUrl: string;
  seedOnStart: boolean;
};

let cached: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (cached) return cached;
  const databaseUrl = process.env.DATABASE_URL || "";
  if (!databaseUrl) {
    console.warn("DATABASE_URL is not set. API routes will fail until configured.");
  }
  const seedOnStart = (process.env.SEED_ON_START || "false").toLowerCase() === "true";
  cached = { databaseUrl, seedOnStart };
  return cached;
}
