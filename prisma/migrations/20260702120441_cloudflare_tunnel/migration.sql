-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Settings" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'singleton',
    "ratePerGram" REAL NOT NULL DEFAULT 0.05,
    "ratePerHour" REAL NOT NULL DEFAULT 20,
    "taxRatePercent" REAL NOT NULL DEFAULT 0,
    "aiProvider" TEXT NOT NULL DEFAULT 'openrouter',
    "openRouterApiKey" TEXT,
    "aiModel" TEXT,
    "ollamaBaseUrl" TEXT,
    "ollamaModel" TEXT,
    "fishAudioApiKey" TEXT,
    "fishAudioModel" TEXT,
    "fishAudioVoiceId" TEXT,
    "agentName" TEXT,
    "agentTraits" TEXT,
    "agentStatement" TEXT,
    "autonomousProjectWrites" BOOLEAN NOT NULL DEFAULT false,
    "backgroundAgentEnabled" BOOLEAN NOT NULL DEFAULT false,
    "backgroundAgentIntervalMinutes" INTEGER NOT NULL DEFAULT 60,
    "backgroundAgentLastRunAt" DATETIME,
    "backgroundAgentLastSummary" TEXT,
    "cloudflareTunnelEnabled" BOOLEAN NOT NULL DEFAULT false,
    "cloudflareTunnelUrl" TEXT
);
INSERT INTO "new_Settings" ("agentName", "agentStatement", "agentTraits", "aiModel", "aiProvider", "autonomousProjectWrites", "backgroundAgentEnabled", "backgroundAgentIntervalMinutes", "backgroundAgentLastRunAt", "backgroundAgentLastSummary", "fishAudioApiKey", "fishAudioModel", "fishAudioVoiceId", "id", "ollamaBaseUrl", "ollamaModel", "openRouterApiKey", "ratePerGram", "ratePerHour", "taxRatePercent") SELECT "agentName", "agentStatement", "agentTraits", "aiModel", "aiProvider", "autonomousProjectWrites", "backgroundAgentEnabled", "backgroundAgentIntervalMinutes", "backgroundAgentLastRunAt", "backgroundAgentLastSummary", "fishAudioApiKey", "fishAudioModel", "fishAudioVoiceId", "id", "ollamaBaseUrl", "ollamaModel", "openRouterApiKey", "ratePerGram", "ratePerHour", "taxRatePercent" FROM "Settings";
DROP TABLE "Settings";
ALTER TABLE "new_Settings" RENAME TO "Settings";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
