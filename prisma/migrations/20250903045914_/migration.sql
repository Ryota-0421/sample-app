-- CreateIndex
CREATE INDEX "Post_createdAt_idx" ON "public"."Post"("createdAt");

-- CreateIndex
CREATE INDEX "Post_published_idx" ON "public"."Post"("published");

-- CreateIndex
CREATE INDEX "Post_authorId_idx" ON "public"."Post"("authorId");
