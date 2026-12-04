import { requireSimuladoContext } from '@server/context';
import { ok, parseBody, route } from '@server/http';
import { finishExamSchema } from '@server/schemas';
import { ExamService } from '@server/services/exam';

interface iContext {
  params: Promise<{ id: string }>;
}

/** Entrega a prova e devolve o resultado com o gabarito comentado. A nota é calculada aqui. */
export const POST = route<iContext>(async (request, { params }) => {
  const { user, simulado } = await requireSimuladoContext(request);
  const input = await parseBody(request, finishExamSchema);
  return ok(await ExamService.finish({ userUuid: user.uuid, simulado }, (await params).id, input));
});
