import { HTTP_STATUS } from '@server/errors';
import { ok, route } from '@server/http';
import { simuladoSchema } from '@server/schemas';
import { AuthService } from '@server/services/auth';
import { SimuladoService } from '@server/services/simulado';

interface iContext {
  params: Promise<{ id: string }>;
}

/** Pede acesso a mais um simulado. Fica `pending` até o gestor liberar; pedido repetido não muda nada. */
export const POST = route<iContext>(async (request, { params }) => {
  const user = await AuthService.requireUser(request);
  const parsed = simuladoSchema.safeParse({ simuladoId: (await params).id });
  const simuladoId = parsed.success ? parsed.data.simuladoId : '';
  await SimuladoService.request(user.uuid, [simuladoId]);
  return ok({ simulados: await SimuladoService.listForUser(user.uuid) }, HTTP_STATUS.created);
});
