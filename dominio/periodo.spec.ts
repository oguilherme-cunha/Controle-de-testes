import { faltandoNoPeriodo, limparPeriodo, problemaNasDatas, type CamposPeriodo } from './periodo';
import { Relatorio } from './relatorio';

const campos: CamposPeriodo = {
  codigo: ' RT-2027-01 ',
  nome: 'Reforma Tributária',
  ambiente: '',
  responsavel: 'Fulano',
  objetivo: '',
  dataInicio: '2027-01-04',
  dataFim: '2027-01-29',
};

describe('Período', () => {
  it('exige código, nome do projeto, responsável e as duas datas (ambiente e objetivo são opcionais)', () => {
    expect(faltandoNoPeriodo(campos)).toEqual([]);
    expect(
      faltandoNoPeriodo({ ...campos, codigo: '  ', nome: '', responsavel: '', dataInicio: '', dataFim: 'xx' }),
    ).toEqual(['Código', 'Nome do projeto', 'Responsável', 'Início', 'Fim']);
  });

  it('o fim não pode vir antes do início (mesmo dia pode)', () => {
    expect(problemaNasDatas(campos)).toBeNull();
    expect(problemaNasDatas({ ...campos, dataFim: campos.dataInicio })).toBeNull();
    expect(problemaNasDatas({ ...campos, dataFim: '2027-01-03' })).toMatch(/antes do início/);
  });

  it('limparPeriodo tira os espaços sobrando', () => {
    expect(limparPeriodo(campos).codigo).toBe('RT-2027-01');
  });

  it('o relatório guarda o período atual; sem período, fica null', () => {
    const periodo = { id: 2, ...limparPeriodo(campos) };
    expect(Relatorio.montar({ testers: [], casos: [], execucoes: [], periodo }).periodo).toEqual(periodo);
    expect(Relatorio.montar({ testers: [], casos: [], execucoes: [] }).periodo).toBeNull();
    expect(Relatorio.vazio().periodo).toBeNull();
  });
});
