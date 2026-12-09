/** Data no formato "AAAA-MM-DD" (como o banco e o <input type="date"> usam). */
export type DataISO = string;

const ISO = /^(\d{4})-(\d{2})-(\d{2})/;

/** Extrai "AAAA-MM-DD" do início do valor; "" quando não for uma data. */
export function normalizarISO(valor: unknown): DataISO {
  const m = ISO.exec(String(valor ?? '').trim());
  return m ? `${m[1]}-${m[2]}-${m[3]}` : '';
}

/** "2026-12-08" -> "08/12/2026"; "" quando não for uma data. */
export function paraBR(iso: unknown): string {
  const m = ISO.exec(String(iso ?? '').trim());
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

/** Data local (não UTC) no formato ISO. */
export function dataISO(data: Date = new Date()): DataISO {
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}
