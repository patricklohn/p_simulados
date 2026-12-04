import { Kysely, PostgresDialect } from 'kysely';
import type { DB } from './model';
import { createPool } from './pool';

type tTransactionTrx = Kysely<DB>;

declare global {
  var appDb: Kysely<DB> | undefined;
}

/**
 * Instância do Kysely, criada no primeiro uso e reaproveitada entre requisições (e entre recargas do `next dev`).
 */
export function getDb(): Kysely<DB> {
  globalThis.appDb ??= new Kysely<DB>({ dialect: new PostgresDialect({ pool: createPool() }) });
  return globalThis.appDb;
}

export type { tTransactionTrx };
