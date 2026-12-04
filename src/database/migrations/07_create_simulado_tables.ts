import { type Kysely, sql } from 'kysely';

/** Tabelas de conteúdo que passam a ter dono (`simulado_id`). `topic`, `question` e `schedule_event` herdam do pai. */
const OWNED_TABLES = ['area', 'subject', 'schedule_group', 'taf_test', 'essay_theme', 'exam'] as const;

/** Tabelas de uma linha só que passam a ter uma linha por simulado (a PK vira `simulado_id`). */
const SINGLE_ROW_TABLES = ['contest', 'essay_guide'] as const;

/** O simulado que já existia antes desta migration: todo o conteúdo e o histórico atuais são dele. */
const LEGACY_SIMULADO = 'pmsc';

/**
 * O app deixa de ser só do PMSC e passa a ter vários simulados (concursos).
 *
 * - `simulado`: catálogo. Cada linha é um concurso, com nome, regras de aprovação e `is_active` (aparece ou não no
 *   cadastro e no seletor).
 * - `user_simulado`: quais simulados cada usuário pediu e quais estão liberados. Nasce `pending` e o gestor libera
 *   no banco (`UPDATE user_simulado SET status = 'active' ...`), como já é feito com o `user`.
 * - O conteúdo (áreas, matérias, cronograma, TAF, redação) e as provas (`exam`) ganham `simulado_id`.
 * - `contest` e `essay_guide` deixam de ser linha única: passam a ter uma linha por simulado.
 * - Uma prova em andamento por usuário **em cada simulado**.
 * - `user.last_simulado_id` guarda o último simulado usado.
 *
 * Nada é perdido: todo o conteúdo e as provas atuais ficam no simulado `pmsc`, e cada usuário existente recebe o
 * acesso ao `pmsc` com o mesmo status que ele tem hoje (quem já estava ativo continua usando normalmente).
 * Os ids de conteúdo atuais não mudam (`exam.question_ids` e `study_topic` continuam valendo).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable('simulado')
    // Slug: `pmsc`, `pf-agente`...
    .addColumn('id', 'varchar(60)', (col) => col.primaryKey().check(sql`id ~ '^[a-z0-9][a-z0-9-]*$'`))
    .addColumn('name', 'varchar(255)', (col) => col.notNull())
    .addColumn('short_name', 'varchar(30)', (col) => col.notNull())
    .addColumn('description', 'text', (col) => col.notNull().defaultTo(''))
    // Caminho em /public (ex.: /simulados/pmsc.svg). Sem ícone, o app usa o padrão.
    .addColumn('icon', 'varchar(255)')
    .addColumn('is_active', 'boolean', (col) => col.notNull().defaultTo(true))
    .addColumn('position', 'integer', (col) => col.notNull().defaultTo(0))
    // { minPercent, noZeroArea }: regra de aprovação da prova objetiva
    .addColumn('rules', 'jsonb', (col) => col.notNull().defaultTo(sql`'{"minPercent":50,"noZeroArea":false}'::jsonb`))
    .addColumn('created_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn('updated_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .execute();

  await db
    .insertInto('simulado')
    .values({
      id: LEGACY_SIMULADO,
      name: 'Soldado PMSC 2026',
      short_name: 'PMSC',
      description: 'Concurso Soldado da Polícia Militar de Santa Catarina (Instituto AOCP).',
      position: 0,
      // Item 8.4 do edital: ≥ 50% dos pontos e nenhuma área de conhecimento zerada
      rules: JSON.stringify({ minPercent: 50, noZeroArea: true }),
    })
    .execute();

  await db.schema
    .createTable('user_simulado')
    .addColumn('user_uuid', 'uuid', (col) => col.notNull().references('user.uuid').onDelete('cascade'))
    .addColumn('simulado_id', 'varchar(60)', (col) =>
      col.notNull().references('simulado.id').onDelete('cascade').onUpdate('cascade')
    )
    .addColumn('status', 'varchar(30)', (col) =>
      col
        .notNull()
        .defaultTo('pending')
        .check(sql`status IN ('pending', 'active', 'blocked')`)
    )
    .addColumn('approved_at', 'timestamptz')
    .addColumn('created_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn('updated_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint('user_simulado_pk', ['user_uuid', 'simulado_id'])
    .execute();

  await db.schema
    .createIndex('user_simulado_status_idx')
    .on('user_simulado')
    .columns(['status', 'simulado_id'])
    .execute();

  // Mesmo comportamento do `user`: ao liberar (→ active), grava quando foi
  await sql`
    CREATE TRIGGER user_simulado_set_approved_at
    BEFORE UPDATE OF status ON user_simulado
    FOR EACH ROW EXECUTE FUNCTION set_user_approved_at();
  `.execute(db);

  // Usuários existentes: acesso ao simulado antigo com o mesmo status do cadastro
  await sql`
    INSERT INTO user_simulado (user_uuid, simulado_id, status, approved_at)
    SELECT uuid, ${LEGACY_SIMULADO}, status, CASE WHEN status = 'active' THEN coalesce(approved_at, now()) END
    FROM "user"
    WHERE deleted_at IS NULL
  `.execute(db);

  // Dono do conteúdo e das provas: tudo o que existe é do simulado antigo
  for (const table of OWNED_TABLES) {
    await sql`
      ALTER TABLE ${sql.table(table)}
      ADD COLUMN simulado_id varchar(60) NOT NULL DEFAULT ${sql.lit(LEGACY_SIMULADO)}
      REFERENCES simulado(id) ON UPDATE CASCADE
    `.execute(db);
    await sql`ALTER TABLE ${sql.table(table)} ALTER COLUMN simulado_id DROP DEFAULT`.execute(db);
  }

  for (const table of ['area', 'subject', 'schedule_group', 'taf_test', 'essay_theme'] as const) {
    await db.schema.createIndex(`${table}_simulado_idx`).on(table).columns(['simulado_id', 'position']).execute();
  }

  // Linha única → uma linha por simulado
  for (const table of SINGLE_ROW_TABLES) {
    await sql`
      ALTER TABLE ${sql.table(table)}
      ADD COLUMN simulado_id varchar(60) NOT NULL DEFAULT ${sql.lit(LEGACY_SIMULADO)}
      REFERENCES simulado(id) ON DELETE CASCADE ON UPDATE CASCADE
    `.execute(db);
    await sql`ALTER TABLE ${sql.table(table)} ALTER COLUMN simulado_id DROP DEFAULT`.execute(db);
    await sql`ALTER TABLE ${sql.table(table)} DROP CONSTRAINT ${sql.raw(`${table}_pkey`)}`.execute(db);
    // A coluna `id` (sempre 1) leva junto o CHECK id = 1
    await sql`ALTER TABLE ${sql.table(table)} DROP COLUMN id`.execute(db);
    await sql`ALTER TABLE ${sql.table(table)} ADD PRIMARY KEY (simulado_id)`.execute(db);
  }

  // Provas: uma em andamento por usuário em cada simulado; histórico filtrado por simulado
  await db.schema.dropIndex('exam_user_in_progress_unique').execute();
  await db.schema
    .createIndex('exam_user_in_progress_unique')
    .on('exam')
    .columns(['user_uuid', 'simulado_id'])
    .unique()
    .where(sql.ref('status'), '=', 'in_progress')
    .execute();
  await db.schema.dropIndex('exam_user_finished_idx').execute();
  await db.schema
    .createIndex('exam_user_finished_idx')
    .on('exam')
    .columns(['user_uuid', 'simulado_id', 'finished_at desc'])
    .execute();

  await sql`
    ALTER TABLE "user"
    ADD COLUMN last_simulado_id varchar(60) REFERENCES simulado(id) ON DELETE SET NULL ON UPDATE CASCADE
  `.execute(db);

  for (const table of ['simulado', 'user_simulado'] as const) {
    await sql`
      CREATE TRIGGER ${sql.raw(`${table}_set_updated_at`)}
      BEFORE UPDATE ON ${sql.table(table)}
      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    `.execute(db);
    await sql`ALTER TABLE ${sql.table(table)} ENABLE ROW LEVEL SECURITY`.execute(db);
  }
}

/**
 * Volta ao app de um simulado só. **Apaga** o conteúdo, as provas e os acessos dos outros simulados (só o `pmsc`
 * sobrevive): rode só se nenhum outro simulado tiver sido cadastrado, ou depois de um backup.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function down(db: Kysely<any>): Promise<void> {
  await sql`ALTER TABLE "user" DROP COLUMN IF EXISTS last_simulado_id`.execute(db);

  // Provas e conteúdo dos outros simulados (tópicos, questões e eventos vão junto pelas FKs em cascata)
  await db.deleteFrom('exam').where('simulado_id', '<>', LEGACY_SIMULADO).execute();
  await db.deleteFrom('subject').where('simulado_id', '<>', LEGACY_SIMULADO).execute();
  for (const table of ['area', 'schedule_group', 'taf_test', 'essay_theme', ...SINGLE_ROW_TABLES] as const) {
    await db.deleteFrom(table).where('simulado_id', '<>', LEGACY_SIMULADO).execute();
  }

  await db.schema.dropIndex('exam_user_finished_idx').execute();
  await db.schema.createIndex('exam_user_finished_idx').on('exam').columns(['user_uuid', 'finished_at desc']).execute();
  await db.schema.dropIndex('exam_user_in_progress_unique').execute();
  await db.schema
    .createIndex('exam_user_in_progress_unique')
    .on('exam')
    .column('user_uuid')
    .unique()
    .where(sql.ref('status'), '=', 'in_progress')
    .execute();

  for (const table of SINGLE_ROW_TABLES) {
    await sql`ALTER TABLE ${sql.table(table)} DROP CONSTRAINT ${sql.raw(`${table}_pkey`)}`.execute(db);
    await sql`ALTER TABLE ${sql.table(table)} ADD COLUMN id smallint NOT NULL DEFAULT 1 CHECK (id = 1)`.execute(db);
    await sql`ALTER TABLE ${sql.table(table)} ADD PRIMARY KEY (id)`.execute(db);
    await sql`ALTER TABLE ${sql.table(table)} DROP COLUMN simulado_id`.execute(db);
  }

  for (const table of ['area', 'subject', 'schedule_group', 'taf_test', 'essay_theme'] as const) {
    await db.schema.dropIndex(`${table}_simulado_idx`).ifExists().execute();
  }
  for (const table of OWNED_TABLES) {
    await sql`ALTER TABLE ${sql.table(table)} DROP COLUMN simulado_id`.execute(db);
  }

  await db.schema.dropTable('user_simulado').ifExists().execute();
  await db.schema.dropTable('simulado').ifExists().execute();
}
