import { requireSimuladoContext } from '@server/context';
import { noContent, ok, parseBody, route } from '@server/http';
import { saveExamSchema } from '@server/schemas';
import { ExamService } from '@server/services/exam';

interface iContext {
  params: Promise<{ id: string }>;
}

const scopeOf = async (request: Request) => {
  const { user, simulado } = await requireSimuladoContext(request);
  return { userUuid: user.uuid, simulado };
};

/** Em andamento: questões sem gabarito. Entregue: resultado e gabarito comentado. */
export const GET = route<iContext>(async (request, { params }) => {
  const scope = await scopeOf(request);
  return ok(await ExamService.get(scope, (await params).id));
});

/** Salva respostas, marcações e a questão atual durante a prova. */
export const PATCH = route<iContext>(async (request, { params }) => {
  const scope = await scopeOf(request);
  const input = await parseBody(request, saveExamSchema);
  return ok(await ExamService.saveProgress(scope, (await params).id, input));
});

/** Descarta a prova em andamento. */
export const DELETE = route<iContext>(async (request, { params }) => {
  const scope = await scopeOf(request);
  await ExamService.discard(scope, (await params).id);
  return noContent();
});
