-- Dinheiro exato em vez de ponto flutuante.
ALTER TABLE "Client" ALTER COLUMN "monthlyFee" SET DATA TYPE DECIMAL(12,2);
ALTER TABLE "Transaction" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2);

ALTER TABLE "Transaction" ADD COLUMN "receiptUrl" TEXT;

-- Grafias antigas viram a única aceita.
UPDATE "Transaction" SET "type" = CASE WHEN lower("type") IN ('entrada', 'income', 'receita') THEN 'entrada' ELSE 'saida' END;
UPDATE "Transaction" SET "status" = 'PENDENTE' WHERE "status" NOT IN ('PAGO', 'PENDENTE', 'ATRASADO', 'EM ANÁLISE');
UPDATE "Client" SET "status" = 'ATIVO' WHERE "status" NOT IN ('ATIVO', 'INADIMPLENTE', 'SUSPENSO');
UPDATE "Task" SET "status" = 'A_FAZER' WHERE "status" NOT IN ('A_FAZER', 'EM_ANDAMENTO', 'CONCLUIDO');
UPDATE "Task" SET "priority" = 'NORMAL' WHERE "priority" NOT IN ('BAIXA', 'NORMAL', 'MEDIA', 'ALTA', 'URGENTE');
UPDATE "Ticket" SET "status" = 'ABERTO' WHERE "status" NOT IN ('ABERTO', 'EM_ANDAMENTO', 'RESOLVIDO', 'FECHADO');
UPDATE "Ticket" SET "priority" = 'NORMAL' WHERE "priority" NOT IN ('BAIXA', 'NORMAL', 'MEDIA', 'ALTA', 'URGENTE');
UPDATE "DocumentRequestItem" SET "status" = 'PENDENTE' WHERE "status" NOT IN ('PENDENTE', 'RECEBIDO', 'DISPENSADO');

-- O banco passa a recusar valor fora da lista.
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_type_check" CHECK ("type" IN ('entrada', 'saida'));
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_status_check" CHECK ("status" IN ('PAGO', 'PENDENTE', 'ATRASADO', 'EM ANÁLISE'));
ALTER TABLE "Client" ADD CONSTRAINT "Client_status_check" CHECK ("status" IN ('ATIVO', 'INADIMPLENTE', 'SUSPENSO'));
ALTER TABLE "Task" ADD CONSTRAINT "Task_status_check" CHECK ("status" IN ('A_FAZER', 'EM_ANDAMENTO', 'CONCLUIDO'));
ALTER TABLE "Task" ADD CONSTRAINT "Task_priority_check" CHECK ("priority" IN ('BAIXA', 'NORMAL', 'MEDIA', 'ALTA', 'URGENTE'));
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_status_check" CHECK ("status" IN ('ABERTO', 'EM_ANDAMENTO', 'RESOLVIDO', 'FECHADO'));
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_priority_check" CHECK ("priority" IN ('BAIXA', 'NORMAL', 'MEDIA', 'ALTA', 'URGENTE'));
ALTER TABLE "DocumentRequestItem" ADD CONSTRAINT "DocumentRequestItem_status_check" CHECK ("status" IN ('PENDENTE', 'RECEBIDO', 'DISPENSADO'));
