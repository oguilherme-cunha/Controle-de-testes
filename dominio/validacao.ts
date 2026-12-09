import type { StatusExecucao } from './status';
import { limpar } from './texto';

/**
 * Regras de preenchimento. Cada função devolve os nomes dos campos
 * obrigatórios que faltam (lista vazia = tudo certo).
 */

export interface CamposCaso {
  titulo: string;
  modulo: string;
}

export interface CamposTester {
  nome: string;
  area: string;
}

export interface CamposResultado {
  testerId: number | null;
  status: StatusExecucao | null;
}

const faltando = (regras: [rotulo: string, preenchido: boolean][]): string[] =>
  regras.filter(([, ok]) => !ok).map(([rotulo]) => rotulo);

export const faltandoNoCaso = (c: CamposCaso): string[] =>
  faltando([
    ['Funcionalidade', !!limpar(c.titulo)],
    ['Módulo', !!limpar(c.modulo)],
  ]);

export const faltandoNoTester = (t: CamposTester): string[] =>
  faltando([
    ['Nome', !!limpar(t.nome)],
    ['Área', !!limpar(t.area)],
  ]);

export const faltandoNoResultado = (r: CamposResultado): string[] =>
  faltando([
    ['Tester', r.testerId !== null],
    ['Resultado', r.status !== null],
  ]);
