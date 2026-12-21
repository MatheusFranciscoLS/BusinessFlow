import { describe, it, expect } from "vitest";
import { buildPixPayload, crc16, normalizePixKey } from "../src/utils/pix.js";

describe("Pix copia e cola (BR Code)", () => {
  it("CRC16 confere com o vetor padrão da indústria", () => {
    expect(crc16("123456789")).toBe("29B1");
  });

  it("reproduz o exemplo do manual do Banco Central (CRC 1D3D)", () => {
    const payload = buildPixPayload({ key: "123e4567-e12b-12d1-a456-426655440000", name: "Fulano de Tal", city: "BRASILIA" });
    expect(payload).toBe("00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D");
  });

  it("inclui valor com duas casas e identificador, e o CRC cobre tudo", () => {
    const payload = buildPixPayload({ key: "pix@escritorio.com.br", name: "Escritório Ágil Ltda", amount: 1234.5, txid: "BF123" });
    expect(payload).toContain("5407" + "1234.50");
    expect(payload).toContain("0505BF123");
    expect(payload).toContain("5920Escritorio Agil Ltda"); // nome sem acento
    expect(payload.slice(-4)).toBe(crc16(payload.slice(0, -4)));
  });

  it("corta nome e cidade no limite do padrão (25 e 15 letras)", () => {
    const payload = buildPixPayload({ key: "a@b.co", name: "N".repeat(40), city: "C".repeat(30) });
    expect(payload).toContain(`5925${"N".repeat(25)}`);
    expect(payload).toContain(`6015${"C".repeat(15)}`);
  });

  it("normaliza as chaves aceitas e recusa o resto", () => {
    expect(normalizePixKey(" Pix@Escritorio.com ")).toBe("pix@escritorio.com");
    expect(normalizePixKey("123.456.789-09")).toBe("12345678909");
    expect(normalizePixKey("12.345.678/0001-95")).toBe("12345678000195");
    expect(normalizePixKey("+55 (11) 91234-5678")).toBe("+5511912345678");
    expect(normalizePixKey("123E4567-E12B-12D1-A456-426655440000")).toBe("123e4567-e12b-12d1-a456-426655440000");
    for (const bad of ["", "abc", "11912345678a", "+1 555 1234", "1234"]) expect(() => normalizePixKey(bad)).toThrow(/Chave Pix inválida/);
  });

  it("recusa valor inválido e identificador com símbolo", () => {
    expect(() => buildPixPayload({ key: "a@b.co", name: "X", amount: 0 })).toThrow(/Valor/);
    expect(() => buildPixPayload({ key: "a@b.co", name: "X", amount: -5 })).toThrow(/Valor/);
    expect(() => buildPixPayload({ key: "a@b.co", name: "X", amount: 10, txid: "com espaço" })).toThrow(/Identificador/);
  });
});
