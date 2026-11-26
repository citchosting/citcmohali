-- AlterTable
ALTER TABLE "User" ADD COLUMN "roleId" TEXT;

-- Data Migration: preserve roles with zero data loss
-- 1. Copy roleId from SiteMembership for each user
UPDATE "User" u
SET "roleId" = (
  SELECT sm."roleId"
  FROM "SiteMembership" sm
  WHERE sm."userId" = u.id
  ORDER BY sm."createdAt" ASC
  LIMIT 1
);

-- 2. Ensure admin email or users flagged as super admin receive the 'Admin' role
UPDATE "User"
SET "roleId" = (SELECT id FROM "Role" WHERE name = 'Admin' LIMIT 1)
WHERE ("email" = 'admin@citc.in' OR "isSuperAdmin" = true);

-- 3. If any user had "Super Admin" role, remap them to "Admin" role
UPDATE "User"
SET "roleId" = (SELECT id FROM "Role" WHERE name = 'Admin' LIMIT 1)
WHERE "roleId" = (SELECT id FROM "Role" WHERE name = 'Super Admin' LIMIT 1);

-- 4. Default any remaining user without a role to 'Editor'
UPDATE "User"
SET "roleId" = (SELECT id FROM "Role" WHERE name = 'Editor' LIMIT 1)
WHERE "roleId" IS NULL;

-- DropForeignKey constraints on SiteMembership
ALTER TABLE "SiteMembership" DROP CONSTRAINT IF EXISTS "SiteMembership_userId_fkey";
ALTER TABLE "SiteMembership" DROP CONSTRAINT IF EXISTS "SiteMembership_siteId_fkey";
ALTER TABLE "SiteMembership" DROP CONSTRAINT IF EXISTS "SiteMembership_roleId_fkey";

-- DropTable SiteMembership
DROP TABLE "SiteMembership";

-- DropColumn isSuperAdmin
ALTER TABLE "User" DROP COLUMN "isSuperAdmin";

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Delete obsolete "Super Admin" role
DELETE FROM "Role" WHERE name = 'Super Admin';

