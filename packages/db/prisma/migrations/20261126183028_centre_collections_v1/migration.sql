-- CreateEnum
CREATE TYPE "TeamKind" AS ENUM ('TRAINER', 'CENTRE_HEAD', 'STAFF');

-- CreateEnum
CREATE TYPE "FaqScope" AS ENUM ('CENTRE', 'GENERAL');

-- CreateEnum
CREATE TYPE "BatchStatus" AS ENUM ('OPEN', 'FILLING_FAST', 'FULL', 'CLOSED');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('WORKSHOP', 'SEMINAR', 'HACKATHON', 'EVENT');

-- CreateEnum
CREATE TYPE "ReviewSource" AS ENUM ('GOOGLE', 'JUSTDIAL', 'OTHER');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('NEW', 'CALLED', 'COUNSELLING_BOOKED', 'VISITED', 'ENROLLED', 'NOT_INTERESTED', 'NOT_REACHABLE');

-- AlterTable
ALTER TABLE "Faq" ADD COLUMN     "courseId" TEXT,
ADD COLUMN     "isSample" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "scope" "FaqScope" NOT NULL DEFAULT 'GENERAL';

-- AlterTable
ALTER TABLE "Page" ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "SiteSetting" ADD COLUMN     "centre" JSONB,
ADD COLUMN     "modules" JSONB;

-- AlterTable
ALTER TABLE "TeamMember" ADD COLUMN     "companiesWorkedAt" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "courseIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "experienceYears" INTEGER,
ADD COLUMN     "isSample" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "kind" "TeamKind" NOT NULL DEFAULT 'STAFF',
ADD COLUMN     "linkedinUrl" TEXT,
ADD COLUMN     "specialisations" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "Subject" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'en',
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "icon" TEXT,
    "imageId" TEXT,
    "description" JSONB,
    "color" TEXT,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "status" "ContentStatus" NOT NULL DEFAULT 'PUBLISHED',
    "publishedAt" TIMESTAMP(3),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,

    CONSTRAINT "Subject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Course" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'en',
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "subjectId" TEXT,
    "isPopular" BOOLEAN NOT NULL DEFAULT false,
    "coverId" TEXT,
    "shortAnswer" TEXT NOT NULL,
    "duration" TEXT NOT NULL,
    "durationHours" INTEGER,
    "mode" TEXT NOT NULL DEFAULT 'classroom',
    "feeFrom" INTEGER NOT NULL,
    "feeNote" TEXT,
    "level" TEXT,
    "syllabus" JSONB NOT NULL DEFAULT '[]',
    "outcomes" JSONB NOT NULL DEFAULT '[]',
    "tools" JSONB,
    "aiIncluded" BOOLEAN NOT NULL DEFAULT true,
    "certificate" TEXT,
    "trainerIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "faqIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "body" JSONB,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "scheduledAt" TIMESTAMP(3),
    "seo" JSONB,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,

    CONSTRAINT "Course_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Batch" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "timing" TEXT NOT NULL,
    "mode" TEXT NOT NULL DEFAULT 'classroom',
    "seatsTotal" INTEGER NOT NULL,
    "seatsLeft" INTEGER NOT NULL,
    "status" "BatchStatus" NOT NULL DEFAULT 'OPEN',
    "isWeekend" BOOLEAN NOT NULL DEFAULT false,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Batch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CentreEvent" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'en',
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" "EventType" NOT NULL DEFAULT 'EVENT',
    "isFree" BOOLEAN NOT NULL DEFAULT true,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3),
    "venue" TEXT,
    "mode" TEXT NOT NULL DEFAULT 'in-person',
    "seatsTotal" INTEGER,
    "seatsLeft" INTEGER,
    "coverId" TEXT,
    "body" JSONB,
    "courseId" TEXT,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "scheduledAt" TIMESTAMP(3),
    "seo" JSONB,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,

    CONSTRAINT "CentreEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlacementStat" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "suffix" TEXT,
    "asOfDate" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "sourceNote" TEXT,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlacementStat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentStory" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'en',
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "photoId" TEXT,
    "courseId" TEXT,
    "batchLabel" TEXT,
    "companyName" TEXT,
    "companyLogoId" TEXT,
    "role" TEXT,
    "packageText" TEXT,
    "quote" TEXT NOT NULL,
    "story" JSONB,
    "videoUrl" TEXT,
    "placedOn" TIMESTAMP(3),
    "consentGiven" BOOLEAN NOT NULL DEFAULT false,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "scheduledAt" TIMESTAMP(3),
    "seo" JSONB,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,

    CONSTRAINT "StudentStory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HiringPartner" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logoId" TEXT,
    "url" TEXT,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HiringPartner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "source" "ReviewSource" NOT NULL DEFAULT 'GOOGLE',
    "authorName" TEXT NOT NULL,
    "authorPhotoId" TEXT,
    "rating" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "reviewDate" TIMESTAMP(3) NOT NULL,
    "reviewUrl" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GalleryAlbum" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'en',
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "coverId" TEXT,
    "items" JSONB NOT NULL DEFAULT '[]',
    "takenOn" TIMESTAMP(3),
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "status" "ContentStatus" NOT NULL DEFAULT 'PUBLISHED',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GalleryAlbum_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CounsellingLead" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "courseInterest" TEXT,
    "source" TEXT NOT NULL,
    "status" "LeadStatus" NOT NULL DEFAULT 'NEW',
    "assignedTo" TEXT,
    "notes" JSONB,
    "followUpDate" TIMESTAMP(3),
    "pageUrl" TEXT,
    "utm" JSONB,
    "deviceType" TEXT,
    "consentGiven" BOOLEAN NOT NULL DEFAULT false,
    "touchLog" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CounsellingLead_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Subject_siteId_status_idx" ON "Subject"("siteId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Subject_siteId_slug_locale_key" ON "Subject"("siteId", "slug", "locale");

-- CreateIndex
CREATE INDEX "Course_siteId_status_publishedAt_idx" ON "Course"("siteId", "status", "publishedAt");

-- CreateIndex
CREATE INDEX "Course_siteId_subjectId_idx" ON "Course"("siteId", "subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "Course_siteId_slug_locale_key" ON "Course"("siteId", "slug", "locale");

-- CreateIndex
CREATE INDEX "Batch_siteId_courseId_idx" ON "Batch"("siteId", "courseId");

-- CreateIndex
CREATE INDEX "Batch_siteId_startDate_idx" ON "Batch"("siteId", "startDate");

-- CreateIndex
CREATE INDEX "CentreEvent_siteId_status_startAt_idx" ON "CentreEvent"("siteId", "status", "startAt");

-- CreateIndex
CREATE UNIQUE INDEX "CentreEvent_siteId_slug_locale_key" ON "CentreEvent"("siteId", "slug", "locale");

-- CreateIndex
CREATE INDEX "PlacementStat_siteId_idx" ON "PlacementStat"("siteId");

-- CreateIndex
CREATE INDEX "StudentStory_siteId_status_idx" ON "StudentStory"("siteId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "StudentStory_siteId_slug_locale_key" ON "StudentStory"("siteId", "slug", "locale");

-- CreateIndex
CREATE INDEX "HiringPartner_siteId_idx" ON "HiringPartner"("siteId");

-- CreateIndex
CREATE INDEX "Review_siteId_source_idx" ON "Review"("siteId", "source");

-- CreateIndex
CREATE INDEX "Review_siteId_featured_idx" ON "Review"("siteId", "featured");

-- CreateIndex
CREATE INDEX "GalleryAlbum_siteId_idx" ON "GalleryAlbum"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "GalleryAlbum_siteId_slug_locale_key" ON "GalleryAlbum"("siteId", "slug", "locale");

-- CreateIndex
CREATE INDEX "CounsellingLead_siteId_status_idx" ON "CounsellingLead"("siteId", "status");

-- CreateIndex
CREATE INDEX "CounsellingLead_siteId_mobile_idx" ON "CounsellingLead"("siteId", "mobile");

-- CreateIndex
CREATE INDEX "CounsellingLead_siteId_createdAt_idx" ON "CounsellingLead"("siteId", "createdAt");

-- AddForeignKey
ALTER TABLE "Subject" ADD CONSTRAINT "Subject_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Course" ADD CONSTRAINT "Course_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Course" ADD CONSTRAINT "Course_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Batch" ADD CONSTRAINT "Batch_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Batch" ADD CONSTRAINT "Batch_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CentreEvent" ADD CONSTRAINT "CentreEvent_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlacementStat" ADD CONSTRAINT "PlacementStat_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentStory" ADD CONSTRAINT "StudentStory_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HiringPartner" ADD CONSTRAINT "HiringPartner_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GalleryAlbum" ADD CONSTRAINT "GalleryAlbum_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CounsellingLead" ADD CONSTRAINT "CounsellingLead_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;
