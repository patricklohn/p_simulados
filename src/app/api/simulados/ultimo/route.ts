import { requireSimuladoContext } from '@server/context';
import { ok, route } from '@server/http';
import { ExamService } from '@server/services/exam';

/** Resultado da última prova entregue no simulado escolhido (ou `null`). */
export const GET = route(async (request) => {
  const { user, simulado } = await requireSimuladoContext(request);
  return ok(await ExamService.lastReview({ userUuid: user.uuid, simulado }));
});
