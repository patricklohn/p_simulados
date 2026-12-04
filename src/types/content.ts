import type { iEssayData } from './essay';
import type { iNotice, iSchedule } from './notice';
import type { iCurrentSimulado } from './simulado';
import type { iSubject } from './subject';

/**
 * Todo o conteúdo do simulado escolhido (`GET /api/conteudo`), lido do banco. As questões ficam de fora (vêm na
 * prova).
 */
export interface iContent {
  /** Simulado (concurso) a que o conteúdo pertence, com a regra de aprovação. */
  simulado: iCurrentSimulado;
  notice: iNotice;
  schedule: iSchedule;
  subjects: iSubject[];
  essay: iEssayData;
  /** `false` quando o simulado não tem redação (a tela some do menu). */
  hasEssay: boolean;
  questionCounts: {
    total: number;
    bySubject: Record<string, number>;
    byTopic: Record<string, number>;
  };
}
