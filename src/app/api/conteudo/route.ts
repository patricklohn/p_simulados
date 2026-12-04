import { requireSimuladoContext } from '@server/context';
import { ok, route } from '@server/http';
import { ContentService } from '@server/services/content';

/** Conteúdo do simulado escolhido (edital, cronograma, matérias, tópicos, redação e contagem de questões). */
export const GET = route(async (request) => {
  const { simulado } = await requireSimuladoContext(request);
  return ok(await ContentService.load(simulado));
});
