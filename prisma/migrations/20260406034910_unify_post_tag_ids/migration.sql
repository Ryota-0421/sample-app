/*
  Warnings:

  - The primary key for the `Post` table will be changed.
  - The primary key for the `PostTag` table will be changed.
  - The primary key for the `Tag` table will be changed.

  Existing numeric IDs are converted to deterministic CUID-shaped strings so
  seeded rows continue to pass the application-level Zod CUID validation.
*/
-- DropForeignKey
ALTER TABLE "PostTag" DROP CONSTRAINT "PostTag_postId_fkey";

-- DropForeignKey
ALTER TABLE "PostTag" DROP CONSTRAINT "PostTag_tagId_fkey";

-- AlterTable
ALTER TABLE "ChatMessage" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "ChatMessage" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "Location" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Location" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- Create deterministic CUID-shaped IDs for existing integer keys before
-- changing column types. They are 25 chars and start with "c".
ALTER TABLE "Post" ADD COLUMN "_newId" TEXT;
ALTER TABLE "Tag" ADD COLUMN "_newId" TEXT;
ALTER TABLE "PostTag" ADD COLUMN "_newId" TEXT;
ALTER TABLE "PostTag" ADD COLUMN "_newPostId" TEXT;
ALTER TABLE "PostTag" ADD COLUMN "_newTagId" TEXT;

UPDATE "Post"
SET "_newId" = 'c' || substr(md5('post-' || "id"::TEXT), 1, 24);

UPDATE "Tag"
SET "_newId" = 'c' || substr(md5('tag-' || "id"::TEXT), 1, 24);

UPDATE "PostTag"
SET "_newId" = 'c' || substr(md5('post-tag-' || "id"::TEXT), 1, 24);

UPDATE "PostTag" AS "pt"
SET "_newPostId" = "p"."_newId"
FROM "Post" AS "p"
WHERE "pt"."postId" = "p"."id";

UPDATE "PostTag" AS "pt"
SET "_newTagId" = "t"."_newId"
FROM "Tag" AS "t"
WHERE "pt"."tagId" = "t"."id";

-- AlterTable
ALTER TABLE "Post" DROP CONSTRAINT "Post_pkey";
ALTER TABLE "Post"
  ALTER COLUMN "id" DROP DEFAULT,
  ALTER COLUMN "id" SET DATA TYPE TEXT USING "_newId";
ALTER TABLE "Post" ADD CONSTRAINT "Post_pkey" PRIMARY KEY ("id");
ALTER TABLE "Post" DROP COLUMN "_newId";
DROP SEQUENCE IF EXISTS "Post_id_seq";

-- AlterTable
ALTER TABLE "Tag" DROP CONSTRAINT "Tag_pkey";
ALTER TABLE "Tag"
  ALTER COLUMN "id" DROP DEFAULT,
  ALTER COLUMN "id" SET DATA TYPE TEXT USING "_newId";
ALTER TABLE "Tag" ADD CONSTRAINT "Tag_pkey" PRIMARY KEY ("id");
ALTER TABLE "Tag" DROP COLUMN "_newId";
DROP SEQUENCE IF EXISTS "Tag_id_seq";

-- AlterTable
ALTER TABLE "PostTag" DROP CONSTRAINT "PostTag_pkey";
ALTER TABLE "PostTag" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "PostTag"
  ALTER COLUMN "id" DROP DEFAULT,
  ALTER COLUMN "id" SET DATA TYPE TEXT USING "_newId",
  ALTER COLUMN "postId" SET DATA TYPE TEXT USING "_newPostId",
  ALTER COLUMN "tagId" SET DATA TYPE TEXT USING "_newTagId";
ALTER TABLE "PostTag" ALTER COLUMN "updatedAt" DROP DEFAULT;
ALTER TABLE "PostTag" ADD CONSTRAINT "PostTag_pkey" PRIMARY KEY ("id");
ALTER TABLE "PostTag" DROP COLUMN "_newId";
ALTER TABLE "PostTag" DROP COLUMN "_newPostId";
ALTER TABLE "PostTag" DROP COLUMN "_newTagId";
DROP SEQUENCE IF EXISTS "PostTag_id_seq";

-- AddForeignKey
ALTER TABLE "PostTag" ADD CONSTRAINT "PostTag_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PostTag" ADD CONSTRAINT "PostTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
