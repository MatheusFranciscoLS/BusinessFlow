// Atualiza o banco no deploy, pelas migrações. O banco de produção foi criado com "db push", sem
// histórico: na primeira vez, as migrações que ele já tem são marcadas como aplicadas.
import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const ALREADY_IN_DB_PUSH = ["0_init", "20261030120000_obrigacoes", "20261221120000_pedido_documentos", "20261222120000_chave_pix_empresa"];
const run = (command) => execSync(`npx prisma ${command}`, { stdio: "inherit" });

const prisma = new PrismaClient();
const [state] = await prisma.$queryRaw`
  SELECT to_regclass('"_prisma_migrations"') IS NOT NULL AS history, to_regclass('"User"') IS NOT NULL AS tables`;
await prisma.$disconnect();

if (state.tables && !state.history) {
  for (const migration of ALREADY_IN_DB_PUSH) run(`migrate resolve --applied ${migration}`);
}
run("migrate deploy");
