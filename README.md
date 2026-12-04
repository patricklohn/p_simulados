# P Simulados

App de estudo para concursos com **vários simulados**: cada concurso (ex.: Soldado PMSC 2026) é um simulado, com edital, cronograma, matérias, questões e regra de aprovação próprios. No cadastro a pessoa escolhe os simulados que quer acessar; o gestor libera o usuário e cada simulado dele no banco. Dentro do app, o simulado em uso aparece no canto superior esquerdo e troca com um toque.

- **Início**: contagem regressiva, próximas datas, atalhos e progresso.
- **Calendário**: cronograma do edital, resumo do concurso (vagas, prova, fases, requisitos) e, se houver, tabelas do TAF.
- **Estudo**: matérias com resumo, pontos-chave, pegadinhas e base legal por tópico, progresso salvo e plano semanal. Página de redação (se o simulado tiver) com temas, rascunho, contador de linhas e estimativa de nota.
- **Simulado**: prova completa (distribuição oficial do edital), por matéria ou rápida; cartão-resposta, salvamento automático, nota com a regra de aprovação do simulado, gabarito comentado e histórico.

Simulados disponíveis hoje: `pmsc` (Soldado PMSC 2026, Instituto AOCP).

Next.js 16 faz o frontend e o backend juntos: as telas ficam em `src/app/**/page.tsx` (componentes em `src/screens`) e a API em `src/app/api/**/route.ts` (regras em `src/server`). O banco é o Postgres do Supabase, acessado só pela API com Kysely, no mesmo padrão de migrations dos backends.

**Tudo vem do banco:** edital, cronograma, TAF, matérias, tópicos, questões e redação ficam em tabelas, separados por simulado (`simulado_id`). Para incluir uma questão ou um tópico, basta inserir a linha (Table Editor do Supabase ou SQL): o app mostra em até 30 segundos.

## Acesso

- Qualquer pessoa cria o cadastro em `/criar-conta`: nome, e-mail, senha e **os simulados que quer acessar** (ao menos um).
- O usuário nasce **pendente** (`user.status`) e não consegue entrar. Cada simulado escolhido também nasce **pendente** (`user_simulado.status`).
- Depois de liberado, o usuário entra e só usa os simulados liberados. Sem nenhum simulado liberado, ele vê a tela "Aguardando liberação do simulado".
- Pelo seletor do canto superior esquerdo ele troca entre os simulados liberados e pode **pedir acesso** a outro do catálogo, que fica pendente até o gestor liberar.
- Toda chamada da API leva o header `x-simulado-id`; a API confere se aquele simulado está liberado para o usuário (senão, 403 `SIMULADO_FORBIDDEN`).
- Sessão igual à do facilita_mei_api: senha com bcrypt (custo 12), access token JWT em memória e refresh token rotativo num cookie `httpOnly` (`/api/auth`), com detecção de reuso. O usuário é conferido no banco a cada requisição.

## Gestão via SQL (gestor)

Não há painel: o gestor libera e bloqueia direto no banco (SQL Editor do Supabase). `user` é palavra reservada, por isso fica entre aspas.

### Fila de pendências

```sql
-- Usuários aguardando liberação, com os simulados que pediram
SELECT u.name, u.email, u.created_at, string_agg(us.simulado_id, ', ') AS simulados
FROM "user" u
LEFT JOIN user_simulado us ON us.user_uuid = u.uuid
WHERE u.status = 'pending' AND u.deleted_at IS NULL
GROUP BY u.uuid
ORDER BY u.created_at;

-- Pedidos de simulado pendentes (de usuários já liberados ou não)
SELECT u.name, u.email, u.status AS status_usuario, s.name AS simulado, us.created_at AS pedido_em
FROM user_simulado us
JOIN "user" u ON u.uuid = us.user_uuid
JOIN simulado s ON s.id = us.simulado_id
WHERE us.status = 'pending'
ORDER BY us.created_at;
```

### Liberar um usuário novo (usuário + simulados que ele pediu)

```sql
UPDATE "user" SET status = 'active' WHERE email = 'pessoa@exemplo.com';

-- Todos os simulados que ele pediu
UPDATE user_simulado SET status = 'active'
WHERE user_uuid = (SELECT uuid FROM "user" WHERE email = 'pessoa@exemplo.com')
  AND status = 'pending';
```

`approved_at` é preenchido sozinho (trigger) nas duas tabelas.

### Liberar, bloquear ou dar um simulado específico

```sql
-- Liberar só um simulado
UPDATE user_simulado SET status = 'active'
WHERE simulado_id = 'pmsc'
  AND user_uuid = (SELECT uuid FROM "user" WHERE email = 'pessoa@exemplo.com');

-- Bloquear um simulado (perde o acesso a ele na hora; os outros continuam)
UPDATE user_simulado SET status = 'blocked'
WHERE simulado_id = 'pmsc'
  AND user_uuid = (SELECT uuid FROM "user" WHERE email = 'pessoa@exemplo.com');

-- Dar acesso a um simulado que a pessoa não pediu (já liberado)
INSERT INTO user_simulado (user_uuid, simulado_id, status)
SELECT uuid, 'pmsc', 'active' FROM "user" WHERE email = 'pessoa@exemplo.com'
ON CONFLICT (user_uuid, simulado_id) DO UPDATE SET status = 'active';
```

### Bloquear um usuário inteiro

```sql
UPDATE "user" SET status = 'blocked' WHERE email = 'pessoa@exemplo.com'; -- perde o acesso a tudo na hora
UPDATE "user" SET status = 'active'  WHERE email = 'pessoa@exemplo.com'; -- desbloquear
```

### Ver os acessos de alguém

```sql
SELECT s.id, s.name, us.status, us.approved_at
FROM user_simulado us
JOIN simulado s ON s.id = us.simulado_id
WHERE us.user_uuid = (SELECT uuid FROM "user" WHERE email = 'pessoa@exemplo.com')
ORDER BY s.position;
```

### Catálogo de simulados

```sql
SELECT id, name, short_name, is_active, position, rules FROM simulado ORDER BY position;

-- Tirar um simulado do cadastro e do seletor (quem já tem acesso também deixa de ver)
UPDATE simulado SET is_active = false WHERE id = 'pmsc';

-- Mudar a regra de aprovação (percentual mínimo e se zerar uma área reprova)
UPDATE simulado SET rules = '{"minPercent": 60, "noZeroArea": false}' WHERE id = 'pmsc';
```

### Cadastrar um simulado novo

O jeito recomendado é pelo seed (cria o catálogo e todo o conteúdo de uma vez):

1. Crie a pasta `src/database/seeds/data/<id>` (o nome da pasta é o id: minúsculas, números e hífen, ex.: `pf-agente`) com:
   - `simulado.json`: `{ "nome", "nomeCurto", "descricao", "posicao", "regras": { "minPercent", "noZeroArea" }, "icone"? , "ativo"? }`
   - `edital.json` e `cronograma.json`, no mesmo formato da pasta `pmsc` (sem TAF, use `"taf": { "local": "", "observacoes": [], "testes": [] }`)
   - `materias/*.json` e `questoes/*.json`
   - `redacao.json` (opcional: sem ele o simulado fica sem a tela de redação)
2. **Os ids de conteúdo são globais**: use um prefixo em tudo (`pf-direito`, `pf-informatica`, `pf-informatica-t01`, `pf-informatica-001`...). O seed aborta, sem gravar nada, se algum id já pertencer a outro simulado, e o teste `content-data.test.ts` também acusa.
3. `pnpm test` (valida os arquivos) e `pnpm migrate:seed 01_content --simulado=<id>`.

Para só criar a linha no catálogo (o conteúdo vem depois):

```sql
INSERT INTO simulado (id, name, short_name, description, position, rules)
VALUES ('pf-agente', 'Agente da Polícia Federal', 'PF', 'Concurso Agente PF (Cebraspe).', 1,
        '{"minPercent": 50, "noZeroArea": false}');
```

Enquanto o simulado não tiver conteúdo, quem tiver acesso vê "O conteúdo deste simulado ainda não foi carregado".

### Tornar alguém admin (reservado para o futuro)

```sql
UPDATE "user" SET role = 'admin' WHERE email = 'pessoa@exemplo.com';
```

## Rodar

```bash
nvm use                       # Node 24
pnpm install
cp .env-example .env.local    # DB_* (Supabase, pooler 6543) e JWT_SECRET
pnpm migrate:latest
pnpm migrate:seed 01_content  # carga inicial do conteúdo de todos os simulados (só na primeira vez)
pnpm dev                      # http://localhost:3000
```

`pnpm typecheck && pnpm lint && pnpm test && pnpm build` rodam no `pre-push`.

## Banco (Kysely)

| Comando | O que faz |
| --- | --- |
| `pnpm migrate:latest` / `pnpm migrate:down` | Aplica / reverte migrations de `src/database/migrations` (controle no schema `kysely`) |
| `pnpm migrate:types` | Regenera `src/database/db/model.ts` a partir do banco (preserva ajustes manuais) |
| `pnpm migrate:seed 01_content [--simulado=<id>]` | Carrega o conteúdo de `src/database/seeds/data/<id>` (sem `--simulado`, todas as pastas). Rodar de novo sobrescreve as linhas com o mesmo id |

| Tabela | Conteúdo |
| --- | --- |
| `user`, `refresh_token` | Cadastro (status `pending` / `active` / `blocked`, `last_simulado_id`) e sessões |
| `simulado` | Catálogo: um concurso por linha (nome, `is_active`, `rules` de aprovação) |
| `user_simulado` | Acesso de cada usuário a cada simulado (`pending` / `active` / `blocked`) |
| `area`, `subject`, `topic`, `question` | Áreas e matérias (com `simulado_id` e `exam_questions`, que monta a prova completa), tópicos e questões (herdam o simulado da matéria; `is_active = false` tira das provas novas) |
| `contest`, `schedule_group`, `schedule_event`, `taf_test` | Edital (uma linha por simulado), cronograma e TAF |
| `essay_guide`, `essay_theme` | Orientações (uma linha por simulado) e temas de redação |
| `study_topic`, `exam` | Tópicos estudados e provas de cada usuário (a prova tem `simulado_id`: histórico e prova em andamento são por simulado) |

Todas as tabelas têm RLS ligado e sem políticas: a chave pública do Supabase não lê nada; só a API, conectada como dona do banco.

Exemplo de questão nova (o `id` é gerado se omitido):

```sql
INSERT INTO question (subject_id, topic_id, statement, alternatives, correct_option, explanation, difficulty)
VALUES ('informatica', 'informatica-t01', 'Enunciado...',
        '{"A":"...","B":"...","C":"...","D":"...","E":"..."}', 'C', 'Comentário da resposta...', 'media');
```

## API

Envelope `{ success, result }` / `{ success: false, error: { code, message } }`. Rotas logadas recebem `Authorization: Bearer <access_token>`; as de conteúdo, progresso e provas também `x-simulado-id: <id>` (simulado liberado para o usuário).

| Rota | O que faz |
| --- | --- |
| `POST /api/auth/cadastro` | Cria o cadastro (pendente) com os simulados escolhidos (`simuladoIds`) |
| `POST /api/auth/entrar` · `/renovar` · `/sair` | Sessão |
| `GET /api/auth/eu` | Usuário, simulados que pediu (com o status) e o último usado |
| `PUT /api/auth/simulado-atual` | Guarda o simulado escolhido no seletor |
| `GET /api/catalogo` | Simulados disponíveis (público, usado no cadastro) |
| `POST /api/catalogo/:id/solicitar` | Pede acesso a mais um simulado (pendente) |
| `GET /api/conteudo` | Edital, cronograma, matérias, tópicos, redação e contagem de questões do simulado |
| `GET` · `POST /api/progresso` | Tópicos estudados |
| `GET` · `POST` · `DELETE /api/simulados` | Histórico e simulado atual · começar (a API sorteia, sem gabarito) · limpar histórico |
| `GET` · `PATCH` · `DELETE /api/simulados/:id` | Abrir · salvar respostas durante a prova · descartar |
| `POST /api/simulados/:id/entregar` | Entrega: a API corrige com o gabarito do banco e devolve o gabarito comentado |
| `GET /api/simulados/ultimo` | Último resultado |

## Migração para vários simulados (produção)

A migration `07_create_simulado_tables` transforma o banco do app antigo (só PMSC) sem perder nada: todo o conteúdo e as provas viram do simulado `pmsc`, e cada usuário existente recebe o acesso ao `pmsc` com o status que já tinha (quem estava ativo continua usando normalmente). Ordem sugerida:

1. Backup: `pg_dump` (ou um backup no painel do Supabase).
2. `pnpm migrate:latest` e, logo em seguida, o deploy do código novo. Entre os dois passos o app antigo fica sem conteúdo, então faça os dois juntos.
3. Conferir: `SELECT u.email, us.simulado_id, us.status FROM user_simulado us JOIN "user" u ON u.uuid = us.user_uuid;`
4. `pnpm migrate:down` desfaz a 07 (apaga o que for de outros simulados; só o `pmsc` volta).

## Deploy (Vercel)

1. `npx vercel login` e `npx vercel link`
2. Variáveis em Settings → Environment Variables (as mesmas do `.env-example`; use o pooler do Supabase na porta 6543, porque o host direto só tem IPv6)
3. `npx vercel --prod`

## Conteúdo inicial (`src/database/seeds/data/<simulado>`)

Cada pasta é um simulado. Os JSON são só a carga inicial (`pnpm migrate:seed 01_content`); o app não os lê. O teste `src/database/seeds/content-data.test.ts` valida os arquivos. As questões são inéditas no estilo da banca ou adaptadas de provas anteriores (a origem fica em `source`): material de estudo, confira sempre o texto atualizado da lei.

## Padrões

Frontend no padrão do facilita MEI ([README-PATTERNS.md](README-PATTERNS.md): styled-components, TanStack Query, react-hook-form + Zod, contexto de auth com refresh compartilhado) e banco no padrão dos backends (Kysely, migrations numeradas, `model.ts` gerado, seeds). Diferenças: rotas do Next em vez de react-router; as telas ficam em `src/screens` (a pasta `pages` é reservada pelo Next) e rodam só no navegador.
