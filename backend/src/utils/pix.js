// Pix "copia e cola" estático (BR Code, padrão EMV do Banco Central): só monta o texto
// que o banco lê. Não fala com banco nenhum e não confirma pagamento.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const tlv = (id, value) => `${id}${String(value.length).padStart(2, "0")}${value}`;

// CRC16/CCITT-FALSE (poly 0x1021, início 0xFFFF), em 4 letras maiúsculas.
export function crc16(text) {
  let crc = 0xffff;
  for (const byte of Buffer.from(text, "utf8")) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

// Aceita e-mail, chave aleatória (UUID), telefone (+55...), CPF (11 dígitos) ou CNPJ (14).
// shortcut: não confere os dígitos verificadores de CPF/CNPJ; o banco recusa chave inexistente na hora de pagar.
export function normalizePixKey(raw) {
  const key = String(raw ?? "").trim();
  if (EMAIL.test(key)) return key.toLowerCase();
  if (UUID.test(key)) return key.toLowerCase();
  if (key.startsWith("+")) {
    const digits = key.replace(/\D/g, "");
    if (/^55\d{10,11}$/.test(digits)) return `+${digits}`;
  } else {
    const digits = key.replace(/[.\-/\s]/g, "");
    if (/^(\d{11}|\d{14})$/.test(digits)) return digits;
  }
  throw new Error("Chave Pix inválida. Use e-mail, CPF, CNPJ, telefone com +55 ou chave aleatória.");
}

// Nome e cidade do recebedor: sem acento nem símbolo, no tamanho que o padrão aceita.
const plain = (text, max, fallback) =>
  String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 ]/g, "").trim().slice(0, max).trim() || fallback;

export function buildPixPayload({ key, name, city = "BRASIL", amount = null, txid = "***" }) {
  const pixKey = normalizePixKey(key);
  if (amount !== null && !(Number.isFinite(amount) && amount > 0 && amount < 1e10)) throw new Error("Valor do Pix inválido.");
  if (txid !== "***" && !/^[A-Za-z0-9]{1,25}$/.test(txid)) throw new Error("Identificador do Pix inválido.");

  const body =
    tlv("00", "01") +
    tlv("26", tlv("00", "br.gov.bcb.pix") + tlv("01", pixKey)) +
    tlv("52", "0000") +
    tlv("53", "986") +
    (amount === null ? "" : tlv("54", amount.toFixed(2))) +
    tlv("58", "BR") +
    tlv("59", plain(name, 25, "RECEBEDOR")) +
    tlv("60", plain(city, 15, "BRASIL")) +
    tlv("62", tlv("05", txid)) +
    "6304";
  return body + crc16(body);
}
