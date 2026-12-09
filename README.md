# Relatório de Testes

Aplicação web para acompanhar a homologação de um sistema: **casos de teste**, **testers** e o **resultado de cada pessoa em cada caso**, com resumo por status e por área, filtros e edição pelo próprio site.

**Stack:** Angular 22 (standalone, signals, zoneless) · API em Node/TypeScript (Vercel Functions, zod) · Supabase (Postgres + Auth + RLS) · Vitest

---

## Arquitetura

O projeto tem um **front** (Angular) e uma **API** (funções Node da Vercel). Os dois compartilham o `dominio/`, então as regras de negócio são as mesmas dos dois lados. Em cada lado, o código só depende de **abstrações**: o front conhece contratos de repositório, e a API conhece "portas". As implementações concretas são escolhidas num único ponto ([app.config.ts](src/app/app.config.ts) no front, [tratar.ts](server/http/tratar.ts) na API).

```mermaid
flowchart LR
    subgraph Front["Front (Angular)"]
        UI["funcionalidades/ + ui/"] --> APP["aplicacao/<br/>casos de uso + RelatorioStore"]
        APP --> REPO["dados/repositorios.ts<br/>contratos"]
        HTTP["dados/http/<br/>repositórios HTTP + interceptor"] -. implementa .-> REPO
    end
    subgraph API["API (Vercel Functions)"]
        ROTAS["server/http/<br/>rotas + validação (zod)"] --> UC["server/casos-de-uso/"]
        UC --> PORTAS["server/portas.ts"]
        INFRA["server/infra/supabase.ts"] -. implementa .-> PORTAS
    end
    DOM["dominio/<br/>entidades, regras, contratos"]
    HTTP -- "fetch /api + token" --> ROTAS
    INFRA -- "token do usuário (RLS)" --> DB[(Supabase)]
    Front -- "login (Supabase Auth)" --> DB
    APP --> DOM
    UC --> DOM
```

| Pasta | Responsabilidade |
|---|---|
| [dominio/](dominio/) | Entidades (`Caso`, `Tester`, `Execucao`), o `Relatorio` (liga os dados e responde às consultas), validações e os contratos das requisições. TypeScript puro, usado pelo front e pela API. |
| [api/](api/) | Função da Vercel que atende todo `/api/*` e repassa para `server/`. |
| [server/http/](server/http/) | Roteador, validação dos dados com zod, rotas e tradução de erros para HTTP. |
| [server/casos-de-uso/](server/casos-de-uso/) | Regras das operações: permissão de editor, campos obrigatórios, caso + primeiro resultado gravados juntos (com desfazimento se falhar). |
| [server/infra/](server/infra/) | Repositórios com Supabase, usando o token de quem chamou (o RLS continua valendo). |
| [src/app/dados/](src/app/dados/) | Contratos dos repositórios, a implementação HTTP e o login com Supabase Auth. |
| [src/app/aplicacao/](src/app/aplicacao/) | Casos de uso do front, a `Gravacao` (confere a permissão e recarrega o estado) e o `RelatorioStore`. |
| [src/app/core/](src/app/core/) | Serviços de base: autenticação (abstrata), tema, avisos, navegação e modais. |
| [src/app/ui/](src/app/ui/) | Componentes reutilizáveis: filtro multisseleção, selo de status, barra de progresso, paginação, janela modal. |
| [src/app/funcionalidades/](src/app/funcionalidades/) | As telas: cabeçalho, resumo, abas de casos e testers, modais de edição. |
| [supabase/](supabase/) | SQL das tabelas e das regras de acesso. |
| [legado/](legado/) | Versão anterior (HTML/JS puro), mantida como referência da migração. |

### API

| Método e endereço | O que faz |
|---|---|
| `GET /api/relatorio` | Testers, casos, o período atual e os resultados dele (público) |
| `POST /api/casos` | Cria um caso, com o primeiro resultado opcional |
| `PATCH` / `DELETE /api/casos/:id` | Edita / exclui um caso |
| `POST /api/execucoes` | Adiciona um tester a um caso, com o resultado |
| `PATCH` / `DELETE /api/execucoes/:id` | Edita / remove um resultado |
| `POST /api/testers` | Cria um tester |
| `PATCH` / `DELETE /api/testers/:id` | Edita / exclui um tester (as pendências saem junto) |
| `POST /api/testers/:id/atribuicoes` | Atribui vários casos ao tester |
| `POST /api/periodos` | Abre um novo período de testes, que vira o atual |
| `PATCH /api/periodos/:id` | Edita código, projeto, ambiente, responsável, objetivo e datas do período |
| `GET /api/historico` | Histórico de alterações, do mais recente ao mais antigo (só editores). Filtros: `?tabela=casos\|testers\|execucoes\|periodos`, `?antesDe=<id>` (paginação), `?limite=` (até 100) |

Operações de escrita exigem `Authorization: Bearer <token do Supabase Auth>` de um editor. Erros voltam como `{ "erro": "mensagem" }` com o status adequado (400, 401, 403, 404, 409).

### Decisões

- **Inversão de dependência:** os casos de uso, nos dois lados, dependem de abstrações. Os testes usam implementações em memória: [casos-de-uso.spec.ts](src/app/aplicacao/casos-de-uso.spec.ts) no front e [api.spec.ts](server/http/api.spec.ts) na API, que exercita rotas, validação e permissões sem banco.
- **Domínio compartilhado:** validações e contratos ficam em `dominio/`, então front e API usam as mesmas regras.
- **Segurança em três camadas:** a interface só mostra a edição para editores, a API confere a permissão, e o banco recusa alterações de quem não é editor (RLS em [supabase/](supabase/)). A API usa o token do próprio usuário, então não precisa da chave secreta.
- **Domínio imutável:** cada carga gera um novo `Relatorio`; as telas derivam tudo com `computed()`.
- **Histórico pelo banco:** triggers registram toda criação, edição e exclusão (quem, quando, antes e depois), seja pelo site, pela API ou pelo painel do Supabase. O domínio transforma cada registro em texto legível (`mudancas()` em [dominio/historico.ts](dominio/historico.ts)).
- **Composição em vez de herança:** o estado de "salvando/erro" dos formulários é um objeto (`EstadoGravacao`) usado por cada modal.

---

## Rodando localmente

Requisito: **Node.js 24 ou mais novo** (a versão usada está em [.node-version](.node-version)).

```bash
npm install
npm run dev          # API em :3000 + site em http://localhost:4200
```

| Comando | O que faz |
|---|---|
| `npm run dev` | Sobe a API e o site juntos (o Angular repassa `/api` para a API, ver [proxy.conf.json](proxy.conf.json)) |
| `npm start` / `npm run api` | Só o site / só a API |
| `npm test` | Testes unitários (Vitest), em modo de observação |
| `npm test -- --watch=false` | Testes uma única vez |
| `npm run typecheck` | Verificação de tipos do app, dos testes e da API |
| `npm run build` | Build de produção em `dist/relatorio-de-testes/browser` |

O endereço do Supabase e a chave pública ficam em [src/environments/environment.ts](src/environments/environment.ts). A API usa os mesmos valores, a menos que as variáveis `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` estejam definidas. A chave pública (`sb_publishable_...`) pode ficar no código: quem protege os dados são as regras do banco. **Nunca** coloque ali a chave secreta (`service_role`).

O GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) roda verificação de tipos, testes e build a cada push e pull request.

---

## Banco de dados (Supabase)

### Criar o banco

1. Crie um projeto em <https://supabase.com> (região **South America (São Paulo)**).
2. No **SQL Editor**, rode [supabase/setup.sql](supabase/setup.sql). **Antes, troque `seu-email@exemplo.com` pelo seu e-mail** na última parte do arquivo.
3. Rode [supabase/testers.sql](supabase/testers.sql).
4. Rode [supabase/periodos.sql](supabase/periodos.sql).
5. Rode [supabase/historico.sql](supabase/historico.sql).

**Tabelas:**
- **testers:** as pessoas (nome, usuário do Protheus, área).
- **casos:** as funcionalidades, uma por módulo, sem repetição.
- **periodos:** cada rodada de testes (código, projeto, ambiente, responsável, objetivo e datas). O atual é o mais recente. Ao abrir um novo, dá para manter os testers: as atribuições do anterior são copiadas como Pendente.
- **execucoes:** o resultado de cada pessoa em cada caso, dentro de um período. Atribuir um caso a alguém cria um resultado "Pendente". Abrir um período novo zera os resultados; os anteriores ficam guardados no banco.
- **historico:** cada criação, edição e exclusão nas tabelas acima, gravada por triggers. Só editores leem.

### Criar o usuário de quem vai editar

1. **Authentication → Users → Add user → Create new user**, com o mesmo e-mail cadastrado no `setup.sql`, e marque **Auto Confirm User**.
2. Em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up**.

Só edita quem **tem usuário** e **está na tabela `editores`**. Os demais visitantes apenas visualizam.

- **Novo editor:** crie o usuário e rode `insert into public.editores (email) values ('pessoa@empresa.com');`
- **Remover editor:** `delete from public.editores where email = 'pessoa@empresa.com';`

---

## Publicação (Vercel)

A configuração está em [vercel.json](vercel.json): a Vercel roda `npm run build`, publica `dist/relatorio-de-testes/browser` e transforma [api/index.ts](api/index.ts) numa função que atende todo `/api/*`. Cada push na `main` publica o site; cada push em outra branch gera um link de prévia.

---

## Bom saber

- **Pausa do plano gratuito:** o Supabase pausa projetos gratuitos que ficam cerca de 7 dias sem uso. Os dados não se perdem: abra o projeto no painel e clique em **Restore**.
- **Backup:** no Supabase, **Table Editor → (tabela) → Export → CSV**.
- **Vercel gratuito (Hobby):** os termos limitam o plano a uso pessoal e não comercial. Para uso pela empresa, confira os termos atuais.
