-- CreateTable
CREATE TABLE "exam_result_comments" (
    "id" TEXT NOT NULL,
    "exam_request_id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exam_result_comments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "exam_result_comments_exam_request_id_created_at_idx" ON "exam_result_comments"("exam_request_id", "created_at");

-- AddForeignKey
ALTER TABLE "exam_result_comments" ADD CONSTRAINT "exam_result_comments_exam_request_id_fkey" FOREIGN KEY ("exam_request_id") REFERENCES "exam_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_result_comments" ADD CONSTRAINT "exam_result_comments_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
