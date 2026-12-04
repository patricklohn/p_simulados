import { requireSimuladoContext } from '@server/context';
import { HTTP_STATUS } from '@server/errors';
import { noContent, ok, parseBody, route } from '@server/http';
import { createExamSchema } from '@server/schemas';
import { ExamService } from '@server/services/exam';

const scopeOf = async (request: Request) => {
  const { user, simulado } = await requireSimuladoContext(request);
  return { userUuid: user.uuid, simulado };
};

/** Prova em andamento e histórico do simulado escolhido. */
export const GET = route(async (request) => ok(await ExamService.overview(await scopeOf(request))));

/** Começa uma prova: a API sorteia as questões e devolve sem gabarito. */
export const POST = route(async (request) => {
  const scope = await scopeOf(request);
  const input = await parseBody(request, createExamSchema);
  return ok(await ExamService.create(scope, input), HTTP_STATUS.created);
});

/** Apaga o histórico de provas entregues do simulado escolhido. */
export const DELETE = route(async (request) => {
  await ExamService.clearHistory(await scopeOf(request));
  return noContent();
});
