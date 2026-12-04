import { listSimuladoFolders, loadContentFiles } from './content-files';

const KEYS = ['A', 'B', 'C', 'D', 'E'];
const SIMULADO_IDS = listSimuladoFolders();

it('existe ao menos um simulado em seeds/data', () => {
  expect(SIMULADO_IDS.length).toBeGreaterThan(0);
});

it('ids de conteúdo não se repetem entre simulados (são globais no banco)', () => {
  const seen = new Map<string, string>();
  for (const simuladoId of SIMULADO_IDS) {
    const { notice, subjects, questions } = loadContentFiles(simuladoId);
    const ids = [
      ...notice.provaObjetiva.areas.map((area) => `area:${area.id}`),
      ...subjects.map((subject) => `subject:${subject.id}`),
      ...subjects.flatMap((subject) => subject.topicos.map((topic) => `topic:${topic.id}`)),
      ...questions.map((question) => `question:${question.id}`),
    ];
    for (const id of ids) {
      expect(seen.get(id), `${id} em ${simuladoId}`).toBeUndefined();
      seen.set(id, simuladoId);
    }
  }
});

/** Confere os arquivos do seed de cada simulado: um erro aqui quebraria a carga do banco. */
describe.each(SIMULADO_IDS)('conteúdo do seed (seeds/data/%s)', (simuladoId) => {
  const { simulado, notice, schedule, subjects, questions, essay } = loadContentFiles(simuladoId);
  const SUBJECT_IDS = notice.provaObjetiva.distribuicao.map((item) => item.materia);

  it('id da pasta é um slug válido e o simulado tem nome e regras', () => {
    expect(simuladoId).toMatch(/^[a-z0-9][a-z0-9-]*$/);
    expect(simulado.nome).toBeTruthy();
    expect(simulado.nomeCurto.length).toBeLessThanOrEqual(30);
    expect(simulado.regras.minPercent).toBeGreaterThanOrEqual(0);
    expect(simulado.regras.minPercent).toBeLessThanOrEqual(100);
  });

  it('a distribuição do edital soma o total de questões da prova', () => {
    expect(notice.provaObjetiva.distribuicao.reduce((sum, item) => sum + item.questoes, 0)).toBe(
      notice.provaObjetiva.totalQuestoes
    );
  });

  it('cronograma tem datas válidas e o fim nunca antes do início', () => {
    for (const event of schedule.grupos.flatMap((group) => group.eventos)) {
      expect(event.inicio).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (event.fim) expect(event.fim >= event.inicio).toBe(true);
    }
  });

  it('matérias têm id conhecido e tópicos com id único', () => {
    const topicIds = subjects.flatMap((subject) => subject.topicos.map((topic) => topic.id));
    expect(new Set(topicIds).size).toBe(topicIds.length);
    for (const subject of subjects) {
      expect(SUBJECT_IDS).toContain(subject.id);
      expect(subject.topicos.length).toBeGreaterThan(0);
    }
  });

  it('questões têm id único, 5 alternativas preenchidas, gabarito válido e tópico existente', () => {
    const ids = questions.map((question) => question.id);
    const topicIds = new Set(subjects.flatMap((subject) => subject.topicos.map((topic) => topic.id)));
    expect(new Set(ids).size).toBe(ids.length);
    for (const question of questions) {
      expect(SUBJECT_IDS, question.id).toContain(question.materia);
      expect(Object.keys(question.alternativas).sort(), question.id).toEqual(KEYS);
      expect(
        Object.values(question.alternativas).every((text) => text.trim().length > 0),
        question.id
      ).toBe(true);
      expect(KEYS, question.id).toContain(question.correta);
      expect(['facil', 'media', 'dificil'], question.id).toContain(question.dificuldade);
      expect(topicIds.has(question.topico), `${question.id} → ${question.topico}`).toBe(true);
    }
  });

  it('cada matéria tem questões suficientes para a prova completa', () => {
    for (const { materia, questoes } of notice.provaObjetiva.distribuicao) {
      expect(questions.filter((question) => question.materia === materia).length, materia).toBeGreaterThanOrEqual(
        questoes
      );
    }
  });

  it('redação (se houver) tem temas com proposta e textos motivadores', () => {
    if (!essay) return;
    expect(essay.temas.length).toBeGreaterThan(0);
    for (const theme of essay.temas) {
      expect(theme.proposta).toBeTruthy();
      expect(theme.textosMotivadores.length).toBeGreaterThan(0);
    }
  });
});
