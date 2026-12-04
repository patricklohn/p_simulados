import 'server-only';
import { getDb, type tTransactionTrx } from '@/database/db/kysely';
import { eUserStatus } from '@/database/db/model';
import type { iCurrentSimulado, iSimuladoInfo, iUserSimulado, tSimuladoAccess } from '@/types/simulado';
import { HTTP_STATUS, ServiceError } from '../errors';
import { DEFAULT_RULES } from '../rules/scoring';

const FORBIDDEN = () =>
  new ServiceError(
    HTTP_STATUS.forbidden,
    'SIMULADO_FORBIDDEN',
    'Você não tem acesso liberado a este simulado. Escolha outro ou aguarde a liberação.'
  );

const toInfo = (row: {
  id: string;
  name: string;
  short_name: string;
  description: string;
  icon: string | null;
}): iSimuladoInfo => ({
  id: row.id,
  name: row.name,
  shortName: row.short_name,
  description: row.description,
  icon: row.icon,
});

const catalogQuery = (trx: tTransactionTrx = getDb()) =>
  trx
    .selectFrom('simulado')
    .select(['simulado.id', 'simulado.name', 'simulado.short_name', 'simulado.description', 'simulado.icon'])
    .where('simulado.is_active', '=', true)
    .orderBy('simulado.position')
    .orderBy('simulado.name');

/** Catálogo de simulados e o acesso de cada usuário (`user_simulado`). */
export class SimuladoService {
  /** Simulados ativos do catálogo (cadastro e seletor). */
  static async catalog(): Promise<iSimuladoInfo[]> {
    return (await catalogQuery().execute()).map(toInfo);
  }

  /** Simulados ativos do catálogo com o status do acesso do usuário (só os que ele pediu). */
  static async listForUser(userUuid: string): Promise<iUserSimulado[]> {
    const rows = await catalogQuery()
      .innerJoin('user_simulado', 'user_simulado.simulado_id', 'simulado.id')
      .select('user_simulado.status')
      .where('user_simulado.user_uuid', '=', userUuid)
      .execute();
    return rows.map((row) => ({ ...toInfo(row), status: row.status as tSimuladoAccess }));
  }

  /**
   * Confere se os ids existem e estão ativos no catálogo.
   *
   * @throws {ServiceError} 422 `SIMULADO_NOT_FOUND`
   */
  static async assertAvailable(simuladoIds: string[], trx: tTransactionTrx = getDb()): Promise<void> {
    const rows = await catalogQuery(trx).where('simulado.id', 'in', simuladoIds).execute();
    if (rows.length !== new Set(simuladoIds).size) {
      throw new ServiceError(HTTP_STATUS.unprocessable, 'SIMULADO_NOT_FOUND', 'Simulado não encontrado.');
    }
  }

  /** Cria os pedidos de acesso como `pending`. Pedido que já existe fica como está. */
  static async request(userUuid: string, simuladoIds: string[], trx: tTransactionTrx = getDb()): Promise<void> {
    if (simuladoIds.length === 0) return;
    await this.assertAvailable(simuladoIds, trx);
    await trx
      .insertInto('user_simulado')
      .values([...new Set(simuladoIds)].map((simuladoId) => ({ user_uuid: userUuid, simulado_id: simuladoId })))
      .onConflict((oc) => oc.columns(['user_uuid', 'simulado_id']).doNothing())
      .execute();
  }

  /**
   * Simulado liberado para o usuário, com as regras.
   *
   * @throws {ServiceError} 403 `SIMULADO_FORBIDDEN`
   */
  static async requireAccess(userUuid: string, simuladoId: string): Promise<iCurrentSimulado> {
    if (!simuladoId) throw FORBIDDEN();
    const row = await catalogQuery()
      .innerJoin('user_simulado', 'user_simulado.simulado_id', 'simulado.id')
      .select('simulado.rules')
      .where('simulado.id', '=', simuladoId)
      .where('user_simulado.user_uuid', '=', userUuid)
      .where('user_simulado.status', '=', eUserStatus.active)
      .executeTakeFirst();
    if (!row) throw FORBIDDEN();
    return { ...toInfo(row), rules: { ...DEFAULT_RULES, ...row.rules } };
  }

  /** Guarda o último simulado usado (o app abre nele da próxima vez). */
  static async setLast(userUuid: string, simuladoId: string): Promise<void> {
    await this.requireAccess(userUuid, simuladoId);
    await getDb().updateTable('user').set({ last_simulado_id: simuladoId }).where('uuid', '=', userUuid).execute();
  }

  static async lastOf(userUuid: string): Promise<string | null> {
    const row = await getDb()
      .selectFrom('user')
      .select('last_simulado_id')
      .where('uuid', '=', userUuid)
      .executeTakeFirst();
    return row?.last_simulado_id ?? null;
  }
}
