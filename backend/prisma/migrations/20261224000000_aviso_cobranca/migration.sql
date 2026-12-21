-- AlterTable
ALTER TABLE "Company" ADD COLUMN     "billingReminders" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "reminderBeforeAt" TIMESTAMP(3),
ADD COLUMN     "reminderAfterAt" TIMESTAMP(3);
