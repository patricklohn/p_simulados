import { requireSimuladoContext } from '@server/context';
import { ok, parseBody, route } from '@server/http';
import { studyTopicSchema } from '@server/schemas';
import { StudyService } from '@server/services/study';

/** Tópicos estudados do simulado escolhido. */
export const GET = route(async (request) => {
  const { user, simulado } = await requireSimuladoContext(request);
  return ok({ doneTopics: await StudyService.doneTopics(user.uuid, simulado.id) });
});

/** Marca ou desmarca um tópico. */
export const POST = route(async (request) => {
  const { user, simulado } = await requireSimuladoContext(request);
  const { topicId, isDone } = await parseBody(request, studyTopicSchema);
  await StudyService.setTopic(user.uuid, simulado.id, topicId, isDone);
  return ok({ topicId, isDone });
});
