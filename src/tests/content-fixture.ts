import { loadContentFiles } from '@/database/seeds/content-files';
import type { iContent } from '@/types/content';

/** Simulado usado nos testes de tela. */
export const TEST_SIMULADO_ID = 'pmsc';

const files = loadContentFiles(TEST_SIMULADO_ID);

/** Conteúdo real do seed, no formato do `GET /api/conteudo`, para os testes de tela. */
function buildTestContent(): iContent {
  const { simulado, notice, schedule, subjects, essay, questions } = files;
  const bySubject: Record<string, number> = {};
  const byTopic: Record<string, number> = {};
  for (const question of questions) {
    bySubject[question.materia] = (bySubject[question.materia] ?? 0) + 1;
    byTopic[question.topico] = (byTopic[question.topico] ?? 0) + 1;
  }
  return {
    simulado: {
      id: TEST_SIMULADO_ID,
      name: simulado.nome,
      shortName: simulado.nomeCurto,
      description: simulado.descricao,
      icon: simulado.icone ?? null,
      rules: simulado.regras,
    },
    notice,
    schedule,
    subjects,
    essay: essay ?? { orientacoes: [], criterios: [], temas: [], dicas: [], estrutura: [] },
    hasEssay: Boolean(essay),
    questionCounts: { total: questions.length, bySubject, byTopic },
  };
}

export const TEST_CONTENT = buildTestContent();

/** Questões do seed (para montar respostas falsas da API). */
export const TEST_QUESTIONS = files.questions;
