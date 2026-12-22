import bcrypt from "bcryptjs";
import crypto from "crypto";
import prisma from "../config/prisma.js";
import { DEMO_DOMAIN, DEMO_PROFILES } from "../utils/demo.js";
import { generateObligations } from "./obligations.service.js";

// Carrega a demonstração: um escritório de contabilidade FICTÍCIO, com clientes, lançamentos,
// documentos, chamados, tarefas e auditoria inventados, para mostrar todas as telas.
//
// Segurança:
// - Só mexe em registros da demo (usuários com e-mail @businessflow.demo e a empresa deles).
//   Dados reais nunca são lidos nem apagados.
// - As contas da demo recebem senha aleatória que ninguém conhece: a entrada é só pelo
//   botão de demonstração (DEMO_MODE=true), e a sessão é somente leitura.

const COMPANY_NAME = "Contabilidade Modelo (DEMONSTRAÇÃO)";

const CLIENTS = [
  { name: "Padaria Pão Quente Ltda", regime: "Simples Nacional", fee: 650 },
  { name: "Clínica Vida Plena", regime: "Lucro Presumido", fee: 2200 },
  { name: "Oficina Mecânica Rápida", regime: "Simples Nacional", fee: 780 },
  { name: "Mercadinho Bom Preço", regime: "Simples Nacional", fee: 900 },
  { name: "Studio Bela Forma", regime: "MEI", fee: 180 },
  { name: "Construtora Alicerce", regime: "Lucro Real", fee: 4200 },
  { name: "Escola Aprender Mais", regime: "Lucro Presumido", fee: 1800 },
  { name: "Restaurante Sabor da Casa", regime: "Simples Nacional", fee: 1100 },
  { name: "Loja Moda Viva", regime: "Simples Nacional", fee: 850, status: "INADIMPLENTE" },
  { name: "Consultoria Norte Digital", regime: "Lucro Presumido", fee: 1500 },
  { name: "Transportadora Estrada Certa", regime: "Lucro Real", fee: 3100 },
  { name: "Pet Shop Amigo Fiel", regime: "MEI", fee: 150, status: "SUSPENSO" },
  // os primeiros 12 são citados por posição mais abaixo: acrescente só no fim
  ...[
    ["Farmácia Saúde em Dia", "Simples Nacional", 980], ["Academia Corpo Ativo", "Simples Nacional", 720],
    ["Autopeças Rota Sul", "Lucro Presumido", 1650], ["Escritório de Advocacia Prado", "Lucro Presumido", 1900],
    ["Sorveteria Gelato Bom", "MEI", 190], ["Madeireira Três Pinheiros", "Lucro Real", 3600],
    ["Ótica Visão Clara", "Simples Nacional", 760], ["Hotel Recanto das Águas", "Lucro Presumido", 2800],
    ["Gráfica Impressão Viva", "Simples Nacional", 840], ["Distribuidora Vale Verde", "Lucro Real", 4500],
    ["Salão Charme e Cor", "MEI", 170], ["Imobiliária Porto Seguro", "Lucro Presumido", 2100],
    ["Açougue Corte Nobre", "Simples Nacional", 690], ["Laboratório Diagnose", "Lucro Presumido", 2600],
    ["Floricultura Jardim Secreto", "MEI", 160], ["Marcenaria Arte em Madeira", "Simples Nacional", 620],
    ["Agência Criativa Ponto Alto", "Simples Nacional", 1150], ["Posto Boa Viagem", "Lucro Real", 3900],
    ["Lanchonete Ponto Certo", "Simples Nacional", 580, "INADIMPLENTE"], ["Curso de Idiomas Global", "Simples Nacional", 1300],
    ["Metalúrgica Ferro Forte", "Lucro Real", 4100], ["Papelaria Rabisco", "Simples Nacional", 540],
    ["Clínica Odonto Sorriso", "Lucro Presumido", 1750], ["Confeitaria Doce Mel", "Simples Nacional", 670],
    ["Serralheria Bom Ferro", "MEI", 180, "SUSPENSO"], ["Móveis Casa Nova", "Lucro Presumido", 1550],
    ["Buffet Festa Feliz", "Simples Nacional", 890], ["Tecnologia Nuvem Azul", "Lucro Presumido", 2400],
  ].map(([name, regime, fee, status]) => ({ name, regime, fee, status })),
];

const EXPENSES = [
  { title: "Aluguel do escritório", amount: 4800, category: "Despesas fixas", day: 5 },
  { title: "Folha de pagamento da equipe", amount: 18600, category: "Folha de Pagamento", day: 5 },
  { title: "Pró-labore dos sócios", amount: 7000, category: "Pró-labore", day: 5 },
  { title: "Vale-transporte e alimentação", amount: 2300, category: "Benefícios", day: 5 },
  { title: "Simples Nacional do escritório", amount: 3900, category: "Impostos (Simples)", day: 20 },
  { title: "Tarifas bancárias", amount: 140, category: "Taxas Bancárias", day: 2 },
  { title: "Marketing e anúncios", amount: 900, category: "Marketing", day: 12 },
  { title: "Material de escritório", amount: 280, category: "Despesas fixas", day: 18 },
  { title: "Sistemas e licenças", amount: 520, category: "Tecnologia", day: 15 },
  { title: "Energia e internet", amount: 410, category: "Despesas fixas", day: 20 },
];

const HISTORY_MONTHS = 18;

const SERVICES = [
  ["Abertura de empresa", 1200], ["Alteração contratual", 850], ["Declaração de Imposto de Renda", 480],
  ["Regularização fiscal", 1600], ["Consultoria tributária", 2200], ["Certificado digital", 260],
];

const DOC_TEMPLATES = [
  ["Guia DAS", "Fiscal e Tributário"], ["Alvará de funcionamento", "Alvarás e Licenças"],
  ["Contrato social atualizado", "Societário (Contrato Social)"], ["Balancete do trimestre", "Fiscal e Tributário"],
  ["Certidão negativa de débitos", "Fiscal e Tributário"], ["Recibo da declaração anual", "Fiscal e Tributário"],
];

// [assunto, departamento, pergunta do cliente, resposta do escritório]
const TICKET_TEMPLATES = [
  ["Guia de imposto com valor diferente", "Fiscal", "A guia deste mês veio maior. Podem conferir?", "Conferimos: o faturamento subiu e mudou a faixa. Enviamos a memória de cálculo."],
  ["Admissão de novo funcionário", "Pessoal", "Vamos contratar uma pessoa na próxima semana. O que preciso enviar?", "Documentos pessoais, exame admissional e o salário combinado."],
  ["Pedido de decore", "Contábil", "Preciso de um comprovante de rendimentos para o banco.", "Preparamos até sexta-feira."],
  ["Mudança de endereço", "Societário", "Vamos mudar de ponto. Precisa alterar o contrato?", "Sim. Envie o comprovante do novo endereço."],
  ["Férias de colaborador", "Pessoal", "Como programo as férias do mês que vem?", "Mande o período desejado com 30 dias de antecedência."],
  ["Parcelamento de débito", "Fiscal", "Dá para parcelar o imposto atrasado?", "Dá. Vamos simular as parcelas e enviar."],
  ["Nota fiscal cancelada", "Fiscal", "Cancelei uma nota depois do prazo, e agora?", "Envie o número da nota que fazemos o pedido na prefeitura."],
];

const pad = (n) => String(n).padStart(2, "0");
const noon = (year, month, day) => new Date(Date.UTC(year, month - 1, day, 12));

// Um PDF mínimo (uma página com um texto), só para o Cofre ter arquivos que abrem de verdade.
function samplePdf(text) {
  const content = `BT /F1 20 Tf 60 740 Td (${text.replace(/[()\\]/g, "")}) Tj 0 -32 Td (Documento de demonstracao. Dados ficticios.) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => (pdf += `${String(o).padStart(10, "0")} 00000 n \n`));
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

// Apaga só o que é da demonstração (para poder carregar de novo com datas atuais).
export async function removeDemo() {
  const demoUsers = await prisma.user.findMany({
    where: { email: { endsWith: `@${DEMO_DOMAIN}`, mode: "insensitive" } },
    select: { id: true },
  });
  const ids = demoUsers.map((u) => u.id);
  if (ids.length === 0) return 0;

  await prisma.company.deleteMany({ where: { userId: { in: ids } } }); // leva clientes, lançamentos etc. junto
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
  return ids.length;
}

// Versão do conteúdo da demo. Aumente quando mudar os dados de exemplo: demos carregadas com
// outra versão são recarregadas na próxima entrada. A versão fica nos dois últimos dígitos do
// CNPJ fictício da empresa (sem mudar o banco, e sem depender de relógio).
const DEMO_REVISION = 4;
// Chave Pix fictícia (domínio de demonstração): o código gerado na demo não leva dinheiro a lugar nenhum.
const DEMO_PIX_KEY = "pix@businessflow.demo";
const DEMO_DOCUMENT = `00.000.000/0001-${String(DEMO_REVISION).padStart(2, "0")}`;

let reloading = null;

// A demo tem datas relativas ao dia em que foi carregada. Sem isto, no mês seguinte o Financeiro
// e o DRE apareciam zerados. Recarrega se faltar o honorário do mês corrente (ou se for de uma
// versão antiga) e deixa os dados acompanharem o calendário sem cron nem servidor acordado.
// Chamadas simultâneas esperam a mesma carga (um processo só, como no Render gratuito).
export async function ensureDemoCurrent(now = new Date()) {
  const company = await prisma.company.findFirst({
    where: { name: COMPANY_NAME, user: { email: { equals: DEMO_PROFILES.gestor, mode: "insensitive" } } },
    select: { id: true, document: true },
  });
  const ref = `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}`;
  const current =
    company &&
    company.document === DEMO_DOCUMENT &&
    (await prisma.transaction.count({ where: { companyId: company.id, feeReference: ref } })) > 0;
  if (current) return false;

  reloading ??= seedDemo(now).finally(() => {
    reloading = null;
  });
  await reloading;
  return true;
}

export async function seedDemo(now = new Date()) {
  await removeDemo();

  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;
  const randomPassword = () => bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10);

  // ----- pessoas -----
  const owner = await prisma.user.create({
    data: { name: "Ana Souza (demo)", email: DEMO_PROFILES.gestor, password: await randomPassword(), role: "ADMIN", agencyName: COMPANY_NAME },
  });
  const analyst = await prisma.user.create({
    data: { name: "Bruno Lima (demo)", email: DEMO_PROFILES.analista, password: await randomPassword(), role: "ADMIN" },
  });
  const company = await prisma.company.create({ data: { name: COMPANY_NAME, document: "carregando", pixKey: DEMO_PIX_KEY, userId: owner.id } });
  await prisma.companyMember.create({ data: { userId: analyst.id, companyId: company.id, role: "ANALISTA" } });

  // ----- clientes -----
  const clients = CLIENTS.map((c, i) => ({
    id: crypto.randomUUID(),
    fullName: c.name,
    document: `00.000.0${pad(i + 1)}/0001-00`,
    taxRegime: c.regime,
    monthlyFee: c.fee,
    status: c.status || "ATIVO",
    email: i === 0 ? DEMO_PROFILES.cliente : `contato${i + 1}@cliente.${DEMO_DOMAIN}`,
    phone: `(11) 90000-00${pad(i + 1)}`,
    certificateExpiry: i === 5 ? noon(year, month, 28) : i % 9 === 4 ? noon(year, month + 1 + (Math.floor(i / 9) % 3), 15) : null,
    companyId: company.id,
  }));
  await prisma.client.createMany({ data: clients });
  // O acesso do portal: o cliente 1, com o mesmo e-mail do cadastro.
  await prisma.user.create({
    data: {
      name: "Carlos Mendes (demo)",
      email: DEMO_PROFILES.cliente,
      password: await randomPassword(),
      role: "CLIENT",
      companyAccessId: company.id,
      clientId: clients[0].id,
    },
  });

  // ----- financeiro: 6 meses de honorários e despesas -----
  const transactions = [];
  for (let back = HISTORY_MONTHS - 1; back >= 0; back--) {
    const ref = new Date(Date.UTC(year, month - 1 - back, 1));
    const y = ref.getUTCFullYear();
    const m = ref.getUTCMonth() + 1;
    const isCurrent = back === 0;

    for (const [i, c] of CLIENTS.entries()) {
      if (c.status === "SUSPENSO") continue;
      const lateClient = c.status === "INADIMPLENTE" && back <= 2;
      // No mês atual quase todos já pagaram; dois ainda vão pagar nos próximos dias.
      const dueSoon = isCurrent && (i === 0 || i === 2);
      const open = lateClient || dueSoon || (isCurrent && now.getUTCDate() < 10);
      transactions.push({
        title: `Honorários ${pad(m)}/${y} - ${c.name}`,
        amount: c.fee,
        type: "entrada",
        category: "Honorários",
        date: dueSoon ? new Date(now.getTime() + 5 * 86400000) : noon(y, m, 10),
        status: open ? "PENDENTE" : "PAGO",
        paymentMethod: open ? null : i % 3 === 0 ? "Boleto" : "PIX",
        feeReference: `${y}-${pad(m)}`,
        clientId: clients[i].id,
        companyId: company.id,
      });
    }

    for (const e of EXPENSES) {
      transactions.push({
        title: e.title,
        amount: e.amount + (e.category === "Despesas fixas" && e.title.startsWith("Energia") ? m * 7 : 0),
        type: "saida",
        category: e.category,
        date: noon(y, m, e.day),
        status: isCurrent && e.day > now.getUTCDate() ? "PENDENTE" : "PAGO",
        paymentMethod: "PIX",
        companyId: company.id,
      });
    }

    // serviços avulsos: um ou dois por mês, variando cliente e serviço
    for (let n = 0; n <= back % 2; n++) {
      const [service, amount] = SERVICES[(back + n * 2) % SERVICES.length];
      const i = (back * 5 + n * 7 + 9) % CLIENTS.length;
      transactions.push({
        title: `${service} - ${CLIENTS[i].name}`,
        amount,
        type: "entrada",
        category: "Serviços avulsos",
        date: noon(y, m, isCurrent ? Math.min(8 + n, now.getUTCDate()) : 18 + n),
        status: "PAGO",
        paymentMethod: "PIX",
        clientId: clients[i].id,
        companyId: company.id,
      });
    }
  }
  await prisma.transaction.createMany({ data: transactions });

  // ----- cofre digital -----
  const docs = [
    { client: 0, name: "Contrato de prestação de serviços", file: "contrato-prestacao-servicos.pdf", category: "Societário (Contrato Social)", signed: true, read: true },
    { client: 1, name: "Alvará de funcionamento", file: "alvara-funcionamento.pdf", category: "Alvarás e Licenças", read: true },
    { client: 2, name: "Guia DAS do mês anterior", file: "guia-das.pdf", category: "Fiscal e Tributário" },
    { client: 5, name: "Balanço patrimonial do ano anterior", file: "balanco-patrimonial.pdf", category: "Fiscal e Tributário" },
    { client: 0, name: "Informe de rendimentos", file: "informe-rendimentos.pdf", category: "Enviado pelo cliente", read: true },
  ];
  CLIENTS.slice(0, 30).forEach((c, i) => {
    for (let n = 0; n < (i === 0 ? 6 : 2); n++) {
      const [name, category] = DOC_TEMPLATES[(i + n) % DOC_TEMPLATES.length];
      docs.push({ client: i, name: `${name} - ${c.name}`, file: `documento-${i + 1}-${n + 1}.pdf`, category, read: (i + n) % 3 !== 0 });
    }
  });
  const files = docs.map((d) => {
    const buffer = samplePdf(d.name);
    return { id: crypto.randomUUID(), filename: d.file, size: buffer.length, data: buffer, companyId: company.id };
  });
  await prisma.storedFile.createMany({ data: files });
  await prisma.document.createMany({
    data: docs.map((d, i) => {
      const sentAt = new Date(now.getTime() - (i + 1) * 86400000);
      return {
      name: d.name,
      category: d.category,
      fileUrl: `db:${files[i].id}/${d.file}`,
      clientId: clients[d.client].id,
      companyId: company.id,
      readAt: d.read ? sentAt : null,
      isSigned: Boolean(d.signed),
      signedAt: d.signed ? sentAt : null,
      signedByIp: d.signed ? "203.0.113.10" : null, // faixa de endereços reservada para exemplos
      signatureHash: d.signed ? crypto.createHash("sha256").update(`demo-${d.file}`).digest("hex") : null,
      createdAt: sentAt,
      };
    }),
  });

  // ----- pedidos de documentos da competência anterior (a que o escritório fecha agora) -----
  const prev = month === 1 ? { y: year - 1, m: 12 } : { y: year, m: month - 1 };
  const reference = `${prev.y}-${pad(prev.m)}`;
  const requestsToCreate = [
    { client: 0, items: [["Extrato bancário", true], ["Notas fiscais de saída", true], ["Folha de pagamento", false]] },
    { client: 1, items: [["Extrato bancário", true], ["Notas fiscais de entrada", true]] },
    { client: 3, items: [["Extrato bancário", false], ["Notas fiscais de entrada", false], ["Notas fiscais de saída", false]] },
    { client: 7, items: [["Extrato bancário", true], ["Notas fiscais de saída", false]] },
  ];
  const ITEMS = ["Extrato bancário", "Notas fiscais de entrada", "Notas fiscais de saída", "Folha de pagamento"];
  for (let i = 9; i < 33; i++) {
    if (CLIENTS[i].status === "SUSPENSO") continue;
    // um terço completo, o resto faltando um ou mais itens
    requestsToCreate.push({ client: i, items: ITEMS.slice(0, 2 + (i % 3)).map((label, n) => [label, i % 3 === 0 || n < i % 3]) });
  }
  for (const r of requestsToCreate) {
    await prisma.documentRequest.create({
      data: {
        reference,
        dueDate: noon(year, month, Math.max(now.getUTCDate() - 3, 1)),
        clientId: clients[r.client].id,
        companyId: company.id,
        items: { create: r.items.map(([label, received]) => ({ label, companyId: company.id, status: received ? "RECEBIDO" : "PENDENTE", receivedAt: received ? noon(year, month, 2) : null })) },
      },
    });
  }

  // ----- chamados -----
  const tickets = [
    {
      client: 0, subject: "Dúvida sobre emissão de nota fiscal", department: "Fiscal", status: "ABERTO", unreadClient: true,
      messages: [
        ["CLIENT", "Carlos Mendes (demo)", "Preciso emitir uma nota para um cliente novo. Qual o procedimento?"],
        ["ADMIN", "Ana Souza (demo)", "Olá, Carlos! Me envie o CNPJ do tomador e eu preparo a nota ainda hoje."],
      ],
    },
    {
      client: 1, subject: "Segunda via do contrato social", department: "Societário", status: "RESOLVIDO", unreadClient: false,
      messages: [
        ["CLIENT", "Clínica Vida Plena", "Podem reenviar a cópia do contrato social atualizado?"],
        ["ADMIN", "Bruno Lima (demo)", "Enviado no Cofre Digital. Qualquer dúvida, é só chamar."],
      ],
    },
    {
      client: 5, subject: "Prazo para entrega do balanço", department: "Contábil", status: "EM_ANDAMENTO", unreadClient: false,
      messages: [["CLIENT", "Construtora Alicerce", "Qual a data limite para enviarmos os documentos do balanço?"]],
    },
  ];
  for (let n = 0; n < 21; n++) {
    const [subject, department, question, answer] = TICKET_TEMPLATES[n % TICKET_TEMPLATES.length];
    const client = (n * 3 + 2) % CLIENTS.length;
    const status = n < 3 ? "EM_ANDAMENTO" : "RESOLVIDO";
    tickets.push({
      client, subject, department, status, unreadClient: false,
      messages: [["CLIENT", CLIENTS[client].name, question], ["ADMIN", n % 2 ? "Bruno Lima (demo)" : "Ana Souza (demo)", answer]],
    });
  }
  for (const t of tickets) {
    const ticket = await prisma.ticket.create({
      data: {
        subject: t.subject,
        department: t.department,
        description: t.messages[0][2],
        status: t.status,
        hasUnreadClient: t.unreadClient,
        hasUnreadAdmin: t.status === "EM_ANDAMENTO" && t.messages.at(-1)[0] === "CLIENT",
        clientId: clients[t.client].id,
        companyId: company.id,
      },
    });
    await prisma.ticketMessage.createMany({
      data: t.messages.map(([senderRole, senderName, message]) => ({ ticketId: ticket.id, senderRole, senderName, message })),
    });
  }

  // ----- tarefas: obrigações do mês (calendário) + algumas manuais -----
  // Obrigações que vencem neste mês (a maioria já entregue) e as do mês que vem (em aberto).
  const obligations = await generateObligations(company.id, month, year);
  await prisma.task.updateMany({
    where: { companyId: company.id, obligationKey: { endsWith: `:${year}-${pad(month)}` }, clientId: { notIn: [clients[2].id, clients[8].id] } },
    data: { status: "CONCLUIDO" },
  });
  const next = month === 12 ? { y: year + 1, m: 1 } : { y: year, m: month + 1 };
  const nextObligations = await generateObligations(company.id, next.m, next.y);
  await prisma.task.createMany({
    data: [
      { title: "Conferir extrato bancário - Mercadinho Bom Preço", status: "A_FAZER", priority: "NORMAL", dueDate: noon(year, month, Math.min(now.getUTCDate() + 3, 28)), clientId: clients[3].id },
      { title: "Renovar e-CNPJ - Construtora Alicerce", description: "Certificado vence neste mês.", status: "EM_ANDAMENTO", priority: "URGENTE", dueDate: noon(year, month, 28), clientId: clients[5].id },
      { title: "Fechamento da folha - Escola Aprender Mais", status: "CONCLUIDO", priority: "NORMAL", dueDate: noon(year, month, 1), clientId: clients[6].id },
      { title: "Cobrar honorários em atraso - Loja Moda Viva", status: "A_FAZER", priority: "ALTA", dueDate: noon(year, month, Math.max(now.getUTCDate() - 2, 1)), clientId: clients[8].id },
      ...["Conciliar extrato", "Enviar guia de impostos", "Conferir notas fiscais", "Fechar folha", "Atualizar alvará", "Reunião de resultados"]
        .flatMap((title, n) =>
          [0, 1, 2, 3].map((k) => {
            const i = (n * 4 + k + 10) % CLIENTS.length;
            const status = ["A_FAZER", "EM_ANDAMENTO", "CONCLUIDO", "CONCLUIDO"][k];
            const day = status === "CONCLUIDO" ? Math.max(now.getUTCDate() - n - 1, 1) : now.getUTCDate() + n + 1; // passando do fim do mês, vai para o seguinte
            return { title: `${title} - ${CLIENTS[i].name}`, status, priority: n % 3 === 0 ? "ALTA" : "NORMAL", dueDate: noon(year, month, day), clientId: clients[i].id };
          }),
        ),
    ].map((t) => ({ ...t, companyId: company.id })),
  });

  // ----- auditoria -----
  const actions = [
    ["Ana Souza (demo)", "ADMIN", "CREATE", "CLIENTES", "Cadastrou o novo cliente: Consultoria Norte Digital"],
    ["Bruno Lima (demo)", "ADMIN", "CREATE", "FINANCEIRO", "Registrou o lançamento: Abertura de empresa no valor de R$ 1200"],
    ["Ana Souza (demo)", "ADMIN", "UPDATE", "FINANCEIRO", "Alterou os dados ou status da fatura: Honorários - Padaria Pão Quente Ltda"],
    ["Carlos Mendes (demo)", "CLIENT", "UPDATE", "COFRE DIGITAL", "Assinou eletronicamente o documento: Contrato de prestação de serviços"],
    ["Bruno Lima (demo)", "ADMIN", "CREATE", "DOCUMENTOS", "Fez o upload de um novo documento: Guia DAS do mês anterior"],
    ["Ana Souza (demo)", "ADMIN", "CREATE", "HONORÁRIOS", `Gerou os honorários de ${year}-${pad(month)}`],
  ];
  for (let n = 0; n < 80; n++) {
    const who = n % 2 ? "Bruno Lima (demo)" : "Ana Souza (demo)";
    const client = CLIENTS[(n * 7) % CLIENTS.length].name;
    const [action, moduleName, details] = [
      ["CREATE", "DOCUMENTOS", `Fez o upload de um novo documento para ${client}`],
      ["UPDATE", "FINANCEIRO", `Deu baixa no honorário de ${client}`],
      ["UPDATE", "CLIENTES", `Atualizou o cadastro de ${client}`],
      ["CREATE", "TAREFAS", `Criou uma tarefa para ${client}`],
    ][n % 4];
    actions.push([who, "ADMIN", action, moduleName, details]);
  }
  await prisma.auditLog.createMany({
    data: actions.map(([userName, userRole, action, moduleName, details], i) => ({
      userName, userRole, action, module: moduleName, details, companyId: company.id,
      createdAt: new Date(now.getTime() - i * 3 * 3600 * 1000),
    })),
  });

  // Só agora a demo conta como pronta: uma carga interrompida é refeita na próxima entrada.
  await prisma.company.update({ where: { id: company.id }, data: { document: DEMO_DOCUMENT } });

  return {
    company: COMPANY_NAME,
    clients: clients.length,
    transactions: transactions.length,
    documents: docs.length,
    tickets: tickets.length,
    obligationTasks: obligations.created + nextObligations.created,
    logins: Object.values(DEMO_PROFILES),
  };
}
