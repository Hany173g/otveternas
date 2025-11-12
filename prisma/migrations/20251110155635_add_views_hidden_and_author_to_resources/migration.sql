-- Step 1: Add new columns (authorId as nullable first, others with defaults)
ALTER TABLE "Resource" 
  ADD COLUMN "authorId" TEXT,
  ADD COLUMN "hidden" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "views" INTEGER NOT NULL DEFAULT 0;

-- Step 2: Set default authorId for existing resources (assign to admin user)
UPDATE "Resource" 
SET "authorId" = (SELECT id FROM "User" WHERE email = 'admin@otv.dev' LIMIT 1)
WHERE "authorId" IS NULL;

-- Step 3: Make authorId required now that all rows have values
ALTER TABLE "Resource" ALTER COLUMN "authorId" SET NOT NULL;

-- Step 4: Add foreign key constraint
ALTER TABLE "Resource" ADD CONSTRAINT "Resource_authorId_fkey" 
  FOREIGN KEY ("authorId") REFERENCES "User"("id") 
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- Step 5: Drop the old 'author' column if it exists
ALTER TABLE "Resource" DROP COLUMN IF EXISTS "author";