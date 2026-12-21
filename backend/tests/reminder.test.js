import { describe, it, expect, beforeAll, vi } from "vitest";
import { prisma, resetDatabase, createOffice, uniqueEmail } from "./helpers.js";

vi.mock("../src/services/email.service.js", () => ({
  sendBillingReminder: vi.fn(async () => {}),
  sendPasswordResetEmail: vi.fn(async () => {}),
  sendDocumentNotification: vi.fn(async () => {}),
}));
import { sendBillingReminder } from "../src/services/email.service.js";
import { sendBillingReminders } from "../src/services/reminder.service.js";

const now = new Date("2026-12-15T15:00:00Z");
const day = (d) => new Date(Date.UTC(2026, 11, d, 12));
let office, off, client;

const charge = (companyId, clientId, title, d, extra = {}) =>
  prisma.transaction.create({ data: { title, amount: 100, type: "entrada", category: "Honorários", status: "PENDENTE", date: day(d), companyId, clientId, ...extra } });
const newClient = (companyId) => prisma.client.create({ data: { fullName: "Padaria", email: uniqueEmail("aviso"), companyId } });
const titles = () => sendBillingReminder.mock.calls.map(([m]) => m.title).sort();

beforeAll(async () => {
  await resetDatabase();
  office = await createOffice("AVISO");
  off = await createOffice("SEMAVISO");
  await prisma.company.update({ where: { id: office.company.id }, data: { billingReminders: true } });
  client = await newClient(office.company.id);
  const id = office.company.id;
  await charge(id, client.id, "vence em 3", 18);
  await charge(id, client.id, "vence em 10", 25);
  await charge(id, client.id, "atrasada 3", 12);
  await charge(id, client.id, "atrasada 30", 1);
  await charge(id, client.id, "paga", 17, { status: "PAGO" });
  await charge(off.company.id, (await newClient(off.company.id)).id, "desligado", 18);
});

describe("aviso de cobrança", () => {
  it("manda só para quem ligou, na janela, sem repetir", async () => {
    expect(await sendBillingReminders(now)).toBe(2);
    expect(titles()).toEqual(["atrasada 3", "vence em 3"]);
    expect(await sendBillingReminders(now)).toBe(0);
  });

  it("falha no envio deixa para tentar de novo", async () => {
    await charge(office.company.id, client.id, "falha", 17);
    sendBillingReminder.mockRejectedValueOnce(new Error("sem rede"));
    expect(await sendBillingReminders(now)).toBe(0);
    expect(await sendBillingReminders(now)).toBe(1);
  });
});
