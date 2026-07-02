-- CreateTable
CREATE TABLE "Artifact" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "language" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "archivedAt" DATETIME
);

-- CreateTable
CREATE TABLE "ArtifactVersion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "artifactId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "reason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" DATETIME,
    CONSTRAINT "ArtifactVersion_artifactId_fkey" FOREIGN KEY ("artifactId") REFERENCES "Artifact" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Settings" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'singleton',
    "ratePerGram" REAL NOT NULL DEFAULT 0.05,
    "ratePerHour" REAL NOT NULL DEFAULT 20,
    "taxRatePercent" REAL NOT NULL DEFAULT 0,
    "openRouterApiKey" TEXT,
    "aiModel" TEXT,
    "fishAudioApiKey" TEXT,
    "fishAudioModel" TEXT,
    "fishAudioVoiceId" TEXT,
    "agentName" TEXT,
    "agentTraits" TEXT,
    "agentStatement" TEXT,
    "autonomousProjectWrites" BOOLEAN NOT NULL DEFAULT false
);
INSERT INTO "new_Settings" ("agentName", "agentStatement", "agentTraits", "aiModel", "fishAudioApiKey", "fishAudioModel", "fishAudioVoiceId", "id", "openRouterApiKey", "ratePerGram", "ratePerHour", "taxRatePercent") SELECT "agentName", "agentStatement", "agentTraits", "aiModel", "fishAudioApiKey", "fishAudioModel", "fishAudioVoiceId", "id", "openRouterApiKey", "ratePerGram", "ratePerHour", "taxRatePercent" FROM "Settings";
DROP TABLE "Settings";
ALTER TABLE "new_Settings" RENAME TO "Settings";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Artifact_filePath_key" ON "Artifact"("filePath");

-- CreateIndex
CREATE UNIQUE INDEX "ArtifactVersion_artifactId_versionNumber_key" ON "ArtifactVersion"("artifactId", "versionNumber");
