import { ok, parseBody, route } from '@server/http';
import { simuladoSchema } from '@server/schemas';
import { AuthService } from '@server/services/auth';
import { SimuladoService } from '@server/services/simulado';

/** Guarda o simulado escolhido no seletor (o app abre nele da próxima vez). Só simulado liberado. */
export const PUT = route(async (request) => {
  const user = await AuthService.requireUser(request);
  const { simuladoId } = await parseBody(request, simuladoSchema);
  await SimuladoService.setLast(user.uuid, simuladoId);
  return ok({ simuladoId });
});
