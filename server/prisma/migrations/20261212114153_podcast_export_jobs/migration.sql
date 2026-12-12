-- CreateEnum
CREATE TYPE "PodcastExportStatus" AS ENUM ('QUEUED', 'PREPARING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateTable
CREATE TABLE "PodcastExport" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "recordingId" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "status" "PodcastExportStatus" NOT NULL DEFAULT 'QUEUED',
    "settings" JSONB NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "outputKey" TEXT,
    "sizeBytes" BIGINT NOT NULL DEFAULT 0,
    "durationMs" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "PodcastExport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PodcastExport_outputKey_key" ON "PodcastExport"("outputKey");

-- CreateIndex
CREATE INDEX "PodcastExport_roomId_createdAt_idx" ON "PodcastExport"("roomId", "createdAt");

-- CreateIndex
CREATE INDEX "PodcastExport_recordingId_idx" ON "PodcastExport"("recordingId");

-- CreateIndex
CREATE INDEX "PodcastExport_status_createdAt_idx" ON "PodcastExport"("status", "createdAt");
