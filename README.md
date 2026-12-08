# Relatório de Testes

Aplicação web para acompanhar a homologação de um sistema: **casos de teste**, **testers** e o **resultado de cada pessoa em cada caso**, com resumo por status e por área, filtros e edição pelo próprio site.

**Stack:** Angular 22 (standalone, signals, zoneless) · TypeScript estrito · Supabase (Postgres + Auth + RLS) · Vitest · Vercel

---

## Arquitetura

O código é dividido em camadas. Cada camada só conhece as que estão abaixo dela, e o acesso aos dados é feito por **abstrações**: a troca do Supabase por uma API própria acontece em um único arquivo ([app.config.ts](src/app/app.config.ts)).

```mermaid
flowchart TD
    UI["funcionalidades/ + ui/<br/>componentes Angular"]
    APP["aplicacao/<br/>casos de uso e estado (RelatorioStore)"]
    CONTRATOS["dados/repositorios.ts<br/>contratos (classes abstratas)"]
    SUPA["dados/supabase/<br/>implementação atual"]
    DOM["dominio/<br/>regras de negócio em TypeScript puro"]

    UI --> APP
    UI --> DOM
    APP --> CONTRATOS
    APP --> DOM
    SUPA -. implementa .-> CONTRATOS
    SUPA --> DB[(Supabase)]
```

| Pasta | Responsabilidade |
|---|---|
| [dominio/](dominio/) | Entidades (`Caso`, `Tester`, `Execucao`) e o `Relatorio`, que liga os dados e responde às consultas (status, período, resumo por área, duplicados). Sem Angular nem Supabase, para ser reaproveitado pela API. |
| [src/app/dados/](src/app/dados/) | Contratos dos repositórios e a implementação com Supabase. |
| [src/app/aplicacao/](src/app/aplicacao/) | Casos de uso (`CasosService`, `TestersService`, `ExecucoesService`), a `Gravacao`, que confere a permissão e recarrega o estado depois de cada alteração, e o `RelatorioStore`. |
| [src/app/core/](src/app/core/) | Serviços de base: autenticação (abstrata), tema, avisos, navegação e modais. |
| [src/app/ui/](src/app/ui/) | Componentes reutilizáveis: filtro multisseleção, selo de status, barra de progresso, paginação, janela modal. |
| [src/app/funcionalidades/](src/app/funcionalidades/) | As telas: cabeçalho, resumo, abas de casos e testers, modais de edição. |
| [supabase/](supabase/) | SQL das tabelas e das regras de acesso. |
| [legado/](legado/) | Versão anterior (HTML/JS puro), mantida como referência da migração. |

### Decisões

- **Inversão de dependência:** componentes e casos de uso dependem de `CasosRepository`, `Autenticacao` etc. Os testes de [casos-de-uso.spec.ts](src/app/aplicacao/casos-de-uso.spec.ts) usam implementações falsas em memória, sem banco.
- **Domínio imutável:** cada carga gera um novo `Relatorio`; as telas derivam tudo com `computed()`.
- **Segurança em duas camadas:** a interface só mostra a edição para editores, e o banco recusa alterações de quem não é editor (RLS em [supabase/](supabase/)).
- **Composição em vez de herança:** o estado de "salvando/erro" dos formulários é um objeto (`EstadoGravacao`) usado por cada modal.

---

## Rodando localmente

Requisito: **Node.js 24 ou mais novo** (a versão usada está em [.node-version](.node-version)).

```bash
npm install
npm start            # http://localhost:4200
```

| Comando | O que faz |
|---|---|
| `npm start` | Servidor de desenvolvimento |
| `npm test` | Testes unitários (Vitest), em modo de observação |
| `npm test -- --watch=false` | Testes uma única vez |
| `npm run typecheck` | Verificação de tipos do app e dos testes |
| `npm run build` | Build de produção em `dist/relatorio-de-testes/browser` |

O endereço do Supabase e a chave pública ficam em [src/environments/environment.ts](src/environments/environment.ts). A chave pública (`sb_publishable_...`) pode ficar no código: quem protege os dados são as regras do banco. **Nunca** coloque ali a chave secreta (`service_role`).

O GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) roda verificação de tipos, testes e build a cada push e pull request.

---

## Banco de dados (Supabase)

### Criar o banco

1. Crie um projeto em <https://supabase.com> (região **South America (São Paulo)**).
2. No **SQL Editor**, rode [supabase/setup.sql](supabase/setup.sql). **Antes, troque `seu-email@exemplo.com` pelo seu e-mail** na última parte do arquivo.
3. Rode [supabase/testers.sql](supabase/testers.sql).

**Tabelas:**
- **testers:** as pessoas (nome, usuário do Protheus, área).
- **casos:** as funcionalidades, uma por módulo, sem repetição.
- **execucoes:** o resultado de cada pessoa em cada caso. Atribuir um caso a alguém cria um resultado "Pendente".

### Criar o usuário de quem vai editar

1. **Authentication → Users → Add user → Create new user**, com o mesmo e-mail cadastrado no `setup.sql`, e marque **Auto Confirm User**.
2. Em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up**.

Só edita quem **tem usuário** e **está na tabela `editores`**. Os demais visitantes apenas visualizam.

- **Novo editor:** crie o usuário e rode `insert into public.editores (email) values ('pessoa@empresa.com');`
- **Remover editor:** `delete from public.editores where email = 'pessoa@empresa.com';`

---

## Publicação (Vercel)

A configuração está em [vercel.json](vercel.json): a Vercel roda `npm run build` e publica `dist/relatorio-de-testes/browser`. Cada push na `main` publica o site; cada push em outra branch gera um link de prévia.

---

## Bom saber

- **Pausa do plano gratuito:** o Supabase pausa projetos gratuitos que ficam cerca de 7 dias sem uso. Os dados não se perdem: abra o projeto no painel e clique em **Restore**.
- **Backup:** no Supabase, **Table Editor → (tabela) → Export → CSV**.
- **Vercel gratuito (Hobby):** os termos limitam o plano a uso pessoal e não comercial. Para uso pela empresa, confira os termos atuais.
