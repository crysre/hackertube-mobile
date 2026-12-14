-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

CREATE EXTENSION IF NOT EXISTS vector;

-- CreateEnum
CREATE TYPE "Availability" AS ENUM ('unknown', 'available', 'unavailable', 'private', 'embedding_disabled', 'age_restricted');

-- CreateTable
CREATE TABLE "DatasetVersion" (
    "digest" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "exportedAt" TIMESTAMP(3) NOT NULL,
    "importedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DatasetVersion_pkey" PRIMARY KEY ("digest")
);

-- CreateTable
CREATE TABLE "Channel" (
    "name" TEXT NOT NULL,

    CONSTRAINT "Channel_pkey" PRIMARY KEY ("name")
);

-- CreateTable
CREATE TABLE "Video" (
    "id" VARCHAR(11) NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "channelName" TEXT,
    "summary" TEXT,
    "whyHn" TEXT,
    "primaryTopic" TEXT,
    "contentType" TEXT,
    "level" TEXT,
    "shelfLife" TEXT,
    "quote" JSONB,
    "hn" JSONB NOT NULL,
    "score" DECIMAL(16,6) NOT NULL,
    "recommendationCount" INTEGER NOT NULL,
    "durationSeconds" INTEGER,
    "publishedAt" TIMESTAMP(3),
    "description" TEXT,
    "thumbnailUrl" TEXT,
    "availability" "Availability" NOT NULL DEFAULT 'unknown',
    "metadataCheckedAt" TIMESTAMP(3),
    "digest" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "search" tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('english', "title"), 'A') ||
        setweight(to_tsvector('english', coalesce("primaryTopic", '')), 'B') ||
        setweight(to_tsvector('english', coalesce("summary", '')), 'C')
    ) STORED,

    CONSTRAINT "Video_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Video_search_idx" ON "Video" USING GIN ("search");
ALTER TABLE "Video" ADD CONSTRAINT "Video_valid_id" CHECK ("id" ~ '^[A-Za-z0-9_-]{11}$');
ALTER TABLE "Video" ADD CONSTRAINT "Video_nonnegative_counts"
    CHECK ("recommendationCount" >= 0 AND "durationSeconds" >= 0);

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "areaId" TEXT NOT NULL,
    "areaName" TEXT NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Topic" (
    "name" TEXT NOT NULL,

    CONSTRAINT "Topic_pkey" PRIMARY KEY ("name")
);

-- CreateTable
CREATE TABLE "VideoTopic" (
    "videoId" TEXT NOT NULL,
    "topicName" TEXT NOT NULL,

    CONSTRAINT "VideoTopic_pkey" PRIMARY KEY ("videoId","topicName")
);

-- CreateTable
CREATE TABLE "HackerNewsMention" (
    "videoId" TEXT NOT NULL,
    "commentId" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "author" TEXT,
    "month" TEXT,
    "storyTitle" TEXT,
    "stance" TEXT NOT NULL,
    "why" TEXT,
    "quote" TEXT,
    "text" TEXT,

    CONSTRAINT "HackerNewsMention_pkey" PRIMARY KEY ("videoId","commentId")
);

-- CreateTable
CREATE TABLE "RelatedVideo" (
    "sourceId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "sharedRecommenders" INTEGER NOT NULL,

    CONSTRAINT "RelatedVideo_pkey" PRIMARY KEY ("sourceId","targetId")
);

-- CreateTable
CREATE TABLE "VideoEmbedding" (
    "videoId" TEXT NOT NULL,
    "embedding" vector(384) NOT NULL,

    CONSTRAINT "VideoEmbedding_pkey" PRIMARY KEY ("videoId")
);

-- CreateTable
CREATE TABLE "_CategoryToVideo" (
    "A" TEXT NOT NULL,
    "B" VARCHAR(11) NOT NULL,

    CONSTRAINT "_CategoryToVideo_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "Video_score_id_idx" ON "Video"("score" DESC, "id");

-- CreateIndex
CREATE INDEX "Video_publishedAt_id_idx" ON "Video"("publishedAt" DESC, "id");

-- CreateIndex
CREATE INDEX "Video_digest_idx" ON "Video"("digest");

-- CreateIndex
CREATE INDEX "Video_channelName_idx" ON "Video"("channelName");

-- CreateIndex
CREATE INDEX "VideoTopic_topicName_videoId_idx" ON "VideoTopic"("topicName", "videoId");

-- CreateIndex
CREATE INDEX "RelatedVideo_targetId_idx" ON "RelatedVideo"("targetId");

-- CreateIndex
CREATE INDEX "_CategoryToVideo_B_index" ON "_CategoryToVideo"("B");

-- AddForeignKey
ALTER TABLE "Video" ADD CONSTRAINT "Video_channelName_fkey" FOREIGN KEY ("channelName") REFERENCES "Channel"("name") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Video" ADD CONSTRAINT "Video_digest_fkey" FOREIGN KEY ("digest") REFERENCES "DatasetVersion"("digest") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoTopic" ADD CONSTRAINT "VideoTopic_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "Video"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoTopic" ADD CONSTRAINT "VideoTopic_topicName_fkey" FOREIGN KEY ("topicName") REFERENCES "Topic"("name") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HackerNewsMention" ADD CONSTRAINT "HackerNewsMention_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "Video"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RelatedVideo" ADD CONSTRAINT "RelatedVideo_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Video"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RelatedVideo" ADD CONSTRAINT "RelatedVideo_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "Video"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoEmbedding" ADD CONSTRAINT "VideoEmbedding_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "Video"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CategoryToVideo" ADD CONSTRAINT "_CategoryToVideo_A_fkey" FOREIGN KEY ("A") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CategoryToVideo" ADD CONSTRAINT "_CategoryToVideo_B_fkey" FOREIGN KEY ("B") REFERENCES "Video"("id") ON DELETE CASCADE ON UPDATE CASCADE;
