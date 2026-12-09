import type { Dependencias } from '../portas';

export type Metodo = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface Contexto {
  /** Parâmetros do endereço, ex.: { id: "12" } para /api/casos/:id */
  params: Record<string, string>;
  /** Parâmetros da URL depois do "?", ex.: ?tabela=casos */
  consulta: URLSearchParams;
  /** Corpo JSON já lido (undefined em GET/DELETE). */
  corpo: unknown;
  deps: Dependencias;
}

export interface Resposta {
  status: number;
  corpo?: unknown;
}

export type Manipulador = (ctx: Contexto) => Promise<Resposta>;

export const ok = (corpo: unknown): Resposta => ({ status: 200, corpo });
export const criado = (corpo: unknown): Resposta => ({ status: 201, corpo });
export const semConteudo = (): Resposta => ({ status: 204 });

interface Rota {
  metodo: Metodo;
  partes: string[];
  manipulador: Manipulador;
}

export type Resolucao =
  | { tipo: 'encontrada'; manipulador: Manipulador; params: Record<string, string> }
  | { tipo: 'metodo-nao-permitido'; permitidos: Metodo[] }
  | { tipo: 'nao-encontrada' };

/** Roteador mínimo: padrões como "/api/casos/:id". */
export class Roteador {
  private readonly rotas: Rota[] = [];

  adicionar(metodo: Metodo, padrao: string, manipulador: Manipulador): this {
    this.rotas.push({ metodo, partes: dividir(padrao), manipulador });
    return this;
  }

  resolver(metodo: string, caminho: string): Resolucao {
    const partes = dividir(caminho);
    const permitidos: Metodo[] = [];
    for (const rota of this.rotas) {
      const params = casar(rota.partes, partes);
      if (!params) continue;
      if (rota.metodo === metodo) return { tipo: 'encontrada', manipulador: rota.manipulador, params };
      permitidos.push(rota.metodo);
    }
    return permitidos.length ? { tipo: 'metodo-nao-permitido', permitidos } : { tipo: 'nao-encontrada' };
  }
}

const dividir = (caminho: string) => caminho.split('/').filter(Boolean);

function casar(padrao: string[], partes: string[]): Record<string, string> | null {
  if (padrao.length !== partes.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < padrao.length; i++) {
    const p = padrao[i]!;
    if (p.startsWith(':')) params[p.slice(1)] = decodeURIComponent(partes[i]!);
    else if (p !== partes[i]) return null;
  }
  return params;
}
