import 'server-only';
import type { iMe } from '@/types/auth';
import { type iCurrentSimulado, SIMULADO_HEADER } from '@/types/simulado';
import { AuthService } from './services/auth';
import { SimuladoService } from './services/simulado';

/** Contexto de uma requisição autenticada dentro de um simulado liberado. */
export interface iSimuladoContext {
  user: iMe;
  simulado: iCurrentSimulado;
}

/**
 * Usuário da sessão e o simulado do header `x-simulado-id`, já conferido (acesso `active` e simulado ativo).
 *
 * @throws {ServiceError} 401 `UNAUTHORIZED` · 403 `SIMULADO_FORBIDDEN`
 *
 * @example
 * const { user, simulado } = await requireSimuladoContext(request);
 */
export async function requireSimuladoContext(request: Request): Promise<iSimuladoContext> {
  const user = await AuthService.requireUser(request);
  const simulado = await SimuladoService.requireAccess(user.uuid, request.headers.get(SIMULADO_HEADER)?.trim() ?? '');
  return { user, simulado };
}
