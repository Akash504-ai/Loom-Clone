-- CreateEnum
CREATE TYPE "UploadStatus" AS ENUM ('PENDING', 'UPLOADING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateTable
CREATE TABLE "RecordingUpload" (
    "id" TEXT NOT NULL,
    "trackId" TEXT NOT NULL,
    "expectedBytes" BIGINT NOT NULL,
    "receivedBytes" BIGINT NOT NULL DEFAULT 0,
    "expectedChunks" INTEGER NOT NULL,
    "status" "UploadStatus" NOT NULL DEFAULT 'PENDING',
    "storageKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "RecordingUpload_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UploadChunk" (
    "id" TEXT NOT NULL,
    "uploadId" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "checksum" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UploadChunk_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecordingConsent" (
    "recordingId" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "consentedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecordingConsent_pkey" PRIMARY KEY ("recordingId","participantId")
);

-- CreateIndex
CREATE UNIQUE INDEX "RecordingUpload_trackId_key" ON "RecordingUpload"("trackId");

-- CreateIndex
CREATE UNIQUE INDEX "RecordingUpload_storageKey_key" ON "RecordingUpload"("storageKey");

-- CreateIndex
CREATE INDEX "RecordingUpload_status_updatedAt_idx" ON "RecordingUpload"("status", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "UploadChunk_uploadId_sequence_key" ON "UploadChunk"("uploadId", "sequence");

-- AddForeignKey
ALTER TABLE "RecordingUpload" ADD CONSTRAINT "RecordingUpload_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "RecordingTrack"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UploadChunk" ADD CONSTRAINT "UploadChunk_uploadId_fkey" FOREIGN KEY ("uploadId") REFERENCES "RecordingUpload"("id") ON DELETE CASCADE ON UPDATE CASCADE;
