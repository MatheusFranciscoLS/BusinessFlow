<h1 align="center">
  BusinessFlow 🚀
</h1>

<p align="center">
  <strong>SaaS multiempresa para escritórios de contabilidade</strong>
</p>

<p align="center">
  <a href="https://flowbusiness.vercel.app" target="_blank">
    <img src="https://img.shields.io/badge/🟢_Acessar_Plataforma-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Deploy na Vercel" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/MatheusFranciscoLS/BusinessFlow/actions/workflows/ci.yml">
    <img alt="CI" src="https://github.com/MatheusFranciscoLS/BusinessFlow/actions/workflows/ci.yml/badge.svg">
  </a>
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/static/v1?label=frontend&message=React&color=3182ce&labelColor=1a202c">
  <img alt="Node" src="https://img.shields.io/static/v1?label=backend&message=Node.js&color=33cc95&labelColor=1a202c">
  <img alt="Prisma" src="https://img.shields.io/static/v1?label=ORM&message=Prisma&color=1B222D&labelColor=1a202c">
  <img alt="PostgreSQL" src="https://img.shields.io/static/v1?label=Database&message=PostgreSQL&color=316192&labelColor=1a202c">
</p>

<br>

<p align="center"><strong>Experimente sem cadastro:</strong> no link acima, entre como <em>gestor</em> ou como <em>cliente</em>. A primeira carga pode levar cerca de 1 minuto (servidor gratuito).</p>

<p align="center">Para avaliar rápido: <a href="#-decisões-técnicas">decisões técnicas</a> · <a href="#-testes">testes</a> · <a href="qa">plano e casos de QA</a></p>

<div align="center">
  <img src="docs/prints/demonstracao.png" alt="Demonstração animada: entrada, início, competência, clientes, financeiro, resultados e tarefas" width="100%">
</div>

---

## 💻 Sobre

O **BusinessFlow** é um SaaS multiempresa para escritórios de contabilidade. O escritório acompanha clientes, financeiro (com conciliação de extrato OFX e DRE), documentos, prazos e chamados, e cada cliente acessa o próprio portal. Os dados de cada empresa ficam isolados no back-end.

Ele centraliza:
- **Clientes (CRM):** status, documentos e histórico por empresa.
- **Pedido de documentos:** o escritório lista o que precisa receber de cada cliente na competência (tela Pedidos). O cliente vê o que foi pedido no portal e envia o arquivo direto no item; o escritório também pode marcar como recebido (por e-mail, por exemplo) ou dispensar. O que está pendente aparece no Mapa da competência e conta como atrasado depois do prazo.
- **Pix copia e cola no honorário:** o escritório cadastra a chave Pix no perfil da empresa. Em cada cobrança em aberto, o cliente (no portal) e o gestor veem o código Pix com o valor certo, um botão de copiar e o QR, desenhado no próprio navegador. É o BR Code estático do Banco Central, sem integração com banco: o sistema **não confirma** o pagamento. A baixa continua pela conciliação do extrato ou manual. Na demonstração a chave é fictícia.
- **Financeiro:** lançamentos, faturas pendentes e atrasadas, DRE, importação de extrato OFX e relatórios em PDF e CSV.
- **Tarefas e prazos** por cliente e por empresa.
- **Chamados (helpdesk)** entre o escritório e o cliente, com troca de mensagens.
- **Auditoria:** registro de quem fez o quê em cada módulo.
- **Portal do cliente** e **API pública com chave** para integrações.

Este projeto demonstra isolamento de dados entre empresas, autenticação com JWT e refresh token, validação de entradas e testes de API contra um PostgreSQL de verdade. A demonstração pública usa dados fictícios e é somente leitura. Ela acompanha o calendário: na primeira entrada de um mês novo (ou se ainda não existir), o servidor recarrega os dados de exemplo com as datas do mês corrente, sem rotina agendada para isso (a única rotina externa acorda a API uma vez por dia, para os avisos de cobrança).

---

## 🚀 Stack de Tecnologia

### **Frontend**
- **React.js** com Hooks e Context API
- **Styled Components** (CSS-in-JS)
- **Recharts** (Gráficos interativos e Dashboards)
- **Axios** (Interceptors HTTP e tratamento centralizado de erros)
- **JSPDF + AutoTable** (Geração de relatórios em PDF)

### **Backend**
- **Node.js + Express**
- **Prisma ORM** (Modelagem de dados e tipagem)
- **PostgreSQL** (Hospedado na Neon.tech)
- **JWT & Bcrypt** (Autenticação e segurança de senhas)
- **Zod** (Validação de schemas e regras de negócio)

---

## 🧭 O que o sistema faz

- **Início do gestor:** números do mês (recebido, a receber, em atraso), "Para fazer hoje" (tarefas, chamados, documentos e cobranças que pedem ação) e o fechamento do mês.
- **Mapa da competência:** clientes nas linhas e o mês nas colunas. Um cliente está **fechado** quando todas as obrigações do regime dele no mês foram concluídas (DAS e PGDAS-D no Simples, DCTFWeb no Presumido e no Real). O honorário aparece à parte, como cobrança, e diz se o pagamento foi conciliado com o extrato; documentos enviados pelo cliente aparecem como informação. Cliente sem nenhuma obrigação acompanhada (por exemplo, MEI) aparece como "sem obrigação acompanhada", e o sistema não afirma que fechou.
- **Financeiro:** lançamentos, faturas pendentes e atrasadas, e DRE. Uma rotina diária (meia-noite e um) marca como atrasadas as faturas pendentes vencidas.
- **Importação de extrato bancário** no formato OFX, e relatórios em PDF gerados no navegador.
- **CRM:** clientes por empresa, com status e documentos (upload de arquivos).
- **Agenda e tarefas** por cliente e por empresa.
- **Helpdesk:** chamados com troca de mensagens entre o escritório e o cliente.
- **Auditoria:** registro de quem fez o quê (criar, alterar, excluir) em cada módulo.
- **API pública com chave** (`x-api-key`), para integrações que precisam listar dados da empresa.
- **Perfis de acesso:** gestor e cliente (portal), que só enxerga o que é seu.
- **Equipe:** dono, sócio e analista, com permissões diferentes.
- **Verificação em duas etapas** por código enviado por e-mail.
- **Privacidade (LGPD):** aceite dos termos, exportação dos próprios dados e exclusão do acesso ao portal.

---

## ⚙️ Como rodar localmente

Pré-requisitos: Node.js 24 (a versão está em `backend/.nvmrc`) e um banco PostgreSQL (local ou na nuvem).

### 1. Back-end

```bash
cd backend
npm install
```

Crie o arquivo `backend/.env`:

```env
DATABASE_URL="postgresql://usuario:senha@localhost:5432/businessflow"
JWT_SECRET="troque-por-uma-chave-longa-e-aleatoria"
PORT=3001
# Opcional, só para o envio de e-mails:
EMAIL_USER=""
EMAIL_PASS=""
# Opcional, para testar a demonstração localmente (rode antes: npm run seed:demo):
DEMO_MODE=true
```

Crie as tabelas, carregue os dados de exemplo e inicie:

```bash
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

A API sobe em `http://localhost:3001/api`. O `seed` cria um gestor, uma empresa e clientes de exemplo (veja `backend/prisma/seed.js`). **O seed apaga todos os dados antes de criar os de exemplo, por isso recusa rodar em banco que não seja local.** A senha dos usuários de exemplo é gerada a cada carga e mostrada no final (ou use `SEED_PASSWORD`); ela não fica escrita no código.

#### Migrações do banco

O histórico do banco fica em `backend/prisma/migrations` (a primeira é `0_init`, a foto completa do schema). A CI aplica as migrações em um banco vazio e confere que elas batem com o `schema.prisma`: **quem mudar o schema precisa criar a migração junto**:

```bash
npx prisma migrate dev --name o-que-mudou
```

No deploy, `npm run build` roda `prisma/deploy.js`, que aplica as migrações. Um banco criado antes com `db push` é reconhecido na primeira vez e tem o histórico marcado sozinho.

### 2. Front-end

```bash
cd frontend
npm install
npm start
```

O painel abre em `http://localhost:3000` e fala com a API em `http://localhost:3001/api`. Para apontar para outra API, defina `REACT_APP_API_URL`.

---

## 🧠 Decisões técnicas

| Decisão | Por quê |
| :--- | :--- |
| **Cada dado pertence a uma empresa** (`companyId` em clientes, faturas, documentos, tarefas, chamados e auditoria) | Um escritório nunca vê os dados de outro. O middleware de empresa restringe o perfil CLIENT ao que é dele. |
| **JWT de 1 hora + refresh token em cookie `HttpOnly`** (no banco fica só o hash) | O JavaScript da página não lê a sessão, e dá para encerrá-la no servidor. Na Vercel, `/api/auth/*` passa por proxy para o cookie ser do próprio site. |
| **Camadas de segurança na API:** `helmet`, limite de requisições por usuário (por IP sem login), 10 senhas erradas travam o e-mail por 15 minutos, CORS restrito ao front-end (`CORS_ORIGINS`) e `nosniff` na pasta de uploads | Reduz abuso, ataques simples e arquivos disfarçados. |
| **Validação das entradas com Zod** (login, lançamentos, tarefas, chamados e pedidos) | Recusa dados malformados antes de chegarem ao banco. |
| **Log de auditoria que grava o nome e o perfil de quem agiu** (não só o id) | O histórico continua legível mesmo se o usuário for apagado. |
| **Prisma + PostgreSQL** | Modelo de dados tipado, relações com exclusão em cascata e consultas seguras. |
| **API pública separada, protegida por chave** | Integrações recebem só o necessário (por exemplo, nome, documento e e-mail de clientes ativos). |

---

## 🗺️ Modelo de dados

```mermaid
erDiagram
    User ||--o{ Company : "possui"
    User ||--o{ RefreshToken : "tem"
    Company ||--o{ Client : "atende"
    Company ||--o{ Transaction : "registra"
    Company ||--o{ Document : "guarda"
    Company ||--o{ Task : "organiza"
    Company ||--o{ Ticket : "recebe"
    Company ||--o{ AuditLog : "audita"
    Company ||--o{ ApiKey : "emite"
    Client ||--o{ Transaction : "gera"
    Client ||--o{ Document : "tem"
    Client ||--o{ Task : "tem"
    Client ||--o{ Ticket : "abre"
    Client ||--o{ User : "acessa por"
    Company ||--o{ CompanyMember : "tem equipe"
    User ||--o{ CompanyMember : "participa"
    Client ||--o{ DocumentRequest : "recebe pedido"
    Ticket ||--o{ TicketMessage : "contém"
```

---

## ✅ Testes

O back-end tem testes automatizados que rodam **contra um PostgreSQL de verdade** (não um banco de mentira), porque o ponto mais importante do sistema é o isolamento entre empresas e isso só se prova com o banco real. O GitHub Actions roda tudo a cada push e pull request (`.github/workflows/ci.yml`), e também confere que o painel React compila.

**O que está coberto**

| Área | O que os testes garantem |
| :--- | :--- |
| Autenticação | Cadastro e login, senha criptografada e nunca devolvida, mesma resposta para e-mail desconhecido e senha errada, renovação e encerramento de sessão, token ausente, vencido ou com assinatura errada |
| Acesso por perfil | Gestor só entra na empresa dele; perfil CLIENT fica preso à própria empresa e não entra no CRM nem na auditoria |
| Isolamento entre empresas | Uma empresa não lê, altera nem apaga clientes, lançamentos, chaves de API ou empresas de outra |
| API pública | Exige chave, recusa chave inexistente ou revogada, devolve só clientes ativos e só os campos combinados |
| Regras de negócio | Parcelamento, filtro por mês, paginação, resumo do painel, exclusão em cascata e trilha de auditoria |
| Mapa da competência | Regra de "fechado" (todas as obrigações do regime no mês), MEI nunca aparece como fechado, honorário à parte, isolamento por empresa |
| Pedido de documentos | Pedido por cliente e competência, item só atendido pelo cliente dono dele, isolamento entre empresas e entre clientes, pendente vira atrasado depois do prazo |
| Pix copia e cola | Código idêntico ao exemplo do manual do Banco Central (CRC `1D3D`), chave validada, só cobrança em aberto, só da própria empresa e do próprio cliente |
| Honorário automático | No primeiro acesso do mês, para quem gerou o mês anterior, sem duplicar |
| Aviso de cobrança | Desligado por padrão; 3 dias antes e 3 depois do vencimento, uma vez cada; nunca na demo |
| Demonstração | Acompanha o mês corrente e só mexe em dados `@businessflow.demo` |

**Front-end e QA**

O painel tem testes com Vitest e Testing Library (login, sessão, Início, Mapa da competência, Pedidos de documentos, Pix e o portal do cliente). A pasta [`qa/`](qa) reúne o plano de testes, 40 casos de teste, relatos de bug, uma coleção Postman (30 requisições, 58 verificações) e 6 testes E2E com Playwright. O que ainda **não** foi feito está listado lá com status "A executar", entre eles colar o código Pix num banco real.

**Como rodar**

Use um banco **só de testes** (o nome precisa ter `test`; os testes apagam os dados e se recusam a rodar em outro banco):

```bash
cd backend
export DATABASE_URL="postgresql://usuario:senha@localhost:5432/businessflow_test"
npx prisma migrate deploy
npm test
```

---

## 🔭 Próximos passos

- **Ampliar os testes do front-end** para as telas grandes (Perfil, Clientes, Agenda).
- **Um só padrão visual nas telas**: ainda há estilos inline, `styles.js` e componentes compartilhados misturados.

---

## 📸 Telas da Aplicação

### Entrada, com acesso à demonstração
<div align="center">
  <img src="docs/prints/entrada.jpg" alt="Tela de entrada" width="100%">
</div>

### Mapa da competência
<div align="center">
  <img src="docs/prints/competencia.jpg" alt="Mapa da competência" width="100%">
</div>

### Financeiro
<div align="center">
  <img src="docs/prints/financeiro.jpg" alt="Financeiro" width="100%">
</div>

### Tarefas e prazos
<div align="center">
  <img src="docs/prints/tarefas.jpg" alt="Quadro de tarefas" width="100%">
</div>

### Portal do cliente, no celular
<div align="center">
  <img src="docs/prints/portal-celular.jpg" alt="Portal do cliente no celular" width="300">
</div>

---

## Autor

[Matheus Francisco](https://github.com/MatheusFranciscoLS) · [Portfólio](https://matheusfranciscols.github.io/) · [LinkedIn](https://www.linkedin.com/in/matheusfranciscols)

## Licença

[MIT](LICENSE)
