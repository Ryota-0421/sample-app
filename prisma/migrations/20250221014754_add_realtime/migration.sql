-- CreateTable
CREATE TABLE "Realtime" (
    "id" TEXT NOT NULL,
    "string" TEXT NOT NULL DEFAULT '',
    "number" INTEGER NOT NULL DEFAULT 0,
    "boolean" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Realtime_pkey" PRIMARY KEY ("id")
);
