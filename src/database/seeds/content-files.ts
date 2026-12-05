import { existsSync, readFileSync, readdirSync } from 'node:fs';
import * as path from 'node:path';
import type { iEssayData } from '@/types/essay';
import type { iNotice, iSchedule } from '@/types/notice';
import type { iQuestion } from '@/types/question';
import type { iSimuladoSeed } from '@/types/simulado';
import type { iSubject } from '@/types/subject';

/** No arquivo, `redacao` e `taf` são opcionais (concurso sem redação ou sem TAF). */
type tNoticeFile = Omit<iNotice, 'redacao' | 'taf'> & Partial<Pick<iNotice, 'redacao' | 'taf'>>;

function normalizeNotice(notice: tNoticeFile): iNotice {
  return {
    ...notice,
    redacao: notice.redacao ?? null,
    taf: notice.taf ?? { local: '', observacoes: [], testes: [] },
  };
}

const DATA_DIR = path.join(import.meta.dirname, 'data');

/** Cada pasta em `seeds/data` é um simulado (o nome da pasta é o id, ex.: `pmsc`). */
export function listSimuladoFolders(): string[] {
  return readdirSync(DATA_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

/**
 * Conteúdo de um simulado (`seeds/data/<simuladoId>`). Usado só pelo seed `01_content` e pelo teste que valida os
 * arquivos; o app lê tudo do banco.
 *
 * Arquivos: `simulado.json`, `edital.json`, `cronograma.json`, `materias/*.json`, `questoes/*.json` e, opcional,
 * `redacao.json` (sem ele, o simulado fica sem a tela de redação).
 */
export function loadContentFiles(simuladoId: string) {
  const dir = path.join(DATA_DIR, simuladoId);
  if (!existsSync(dir)) {
    throw new Error(`Pasta do simulado não encontrada: ${dir}`);
  }
  const readJson = <T>(...parts: string[]): T => JSON.parse(readFileSync(path.join(dir, ...parts), 'utf8')) as T;
  const readFolder = <T>(folder: string): T[] =>
    existsSync(path.join(dir, folder))
      ? readdirSync(path.join(dir, folder))
          .filter((file) => file.endsWith('.json'))
          .sort()
          .map((file) => readJson<T>(folder, file))
      : [];

  return {
    simulado: readJson<iSimuladoSeed>('simulado.json'),
    notice: normalizeNotice(readJson<tNoticeFile>('edital.json')),
    schedule: readJson<iSchedule>('cronograma.json'),
    essay: existsSync(path.join(dir, 'redacao.json')) ? readJson<iEssayData>('redacao.json') : null,
    subjects: readFolder<iSubject>('materias'),
    questions: readFolder<iQuestion[]>('questoes').flat(),
  };
}
