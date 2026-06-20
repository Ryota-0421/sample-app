-- CreateIndex
CREATE INDEX "Post_published_createdAt_idx" ON "public"."Post" ("published", "createdAt");

-- CreateIndex
CREATE INDEX "Post_authorId_createdAt_idx" ON "public"."Post" ("authorId", "createdAt");

-- CreateIndex
CREATE INDEX "Post_title_idx" ON "public"."Post" ("title");

-- CreateIndex
CREATE INDEX "Realtime_createdAt_idx" ON "public"."Realtime" ("createdAt");

-- CreateIndex
CREATE INDEX "Tag_name_idx" ON "public"."Tag" ("name");

-- CreateIndex
CREATE INDEX "Tag_createdAt_idx" ON "public"."Tag" ("createdAt");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "public"."User" ("role");

-- CreateIndex
CREATE INDEX "User_createdAt_idx" ON "public"."User" ("createdAt");