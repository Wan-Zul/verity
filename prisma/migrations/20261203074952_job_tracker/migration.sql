/*
  Warnings:

  - You are about to drop the column `cvVersionId` on the `Application` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Application" DROP COLUMN "cvVersionId",
ADD COLUMN     "companyAddress" TEXT,
ADD COLUMN     "companyEmail" TEXT,
ADD COLUMN     "companyPhone" TEXT,
ADD COLUMN     "jobUrl" TEXT,
ADD COLUMN     "location" TEXT,
ADD COLUMN     "tailoredAt" TIMESTAMP(3),
ADD COLUMN     "tailoredCv" JSONB;

-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "onboardedAt" TIMESTAMP(3),
ADD COLUMN     "photo" BYTEA,
ADD COLUMN     "photoMime" TEXT,
ADD COLUMN     "skillGroups" JSONB;

-- Statuses: Assessment folded into Interview
UPDATE "Application" SET "status" = 'Interview' WHERE "status" = 'Assessment';

-- Users who already built a profile skip onboarding
UPDATE "Profile" SET "onboardedAt" = CURRENT_TIMESTAMP
WHERE "userId" IN (SELECT DISTINCT "userId" FROM "ProfileItem");
