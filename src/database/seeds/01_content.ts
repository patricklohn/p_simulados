import type { Kysely, Transaction } from 'kysely';
import type { DB } from '../db/model';
import { eDifficulty } from '../db/model';
import { listSimuladoFolders, loadContentFiles } from './content-files';

const json = (value: unknown) => JSON.stringify(value);

type tTrx = Transaction<DB>;

/**
 * Ids que já existem em **outro** simulado. Os ids são globais (uma matéria `informatica` só pode existir uma vez):
 * sem esta checagem, o upsert tomaria a linha do outro simulado.
 */
async function findForeignIds(trx: tTrx, simuladoId: string, ids: Record<string, string[]>) {
  const conflicts: string[] = [];
  const check = async (label: string, rows: { id: string }[]) => {
    if (rows.length > 0) conflicts.push(`${label}: ${rows.map((row) => row.id).join(', ')}`);
  };
  const some = (list: string[]) => (list.length > 0 ? list : ['']);

  for (const table of ['area', 'subject', 'schedule_group', 'taf_test', 'essay_theme'] as const) {
    await check(
      table,
      await trx
        .selectFrom(table)
        .select('id')
        .where('id', 'in', some(ids[table]))
        .where('simulado_id', '<>', simuladoId)
        .execute()
    );
  }
  await check(
    'topic',
    await trx
      .selectFrom('topic')
      .innerJoin('subject', 'subject.id', 'topic.subject_id')
      .select('topic.id')
      .where('topic.id', 'in', some(ids.topic))
      .where('subject.simulado_id', '<>', simuladoId)
      .execute()
  );
  await check(
    'question',
    await trx
      .selectFrom('question')
      .innerJoin('subject', 'subject.id', 'question.subject_id')
      .select('question.id')
      .where('question.id', 'in', some(ids.question))
      .where('subject.simulado_id', '<>', simuladoId)
      .execute()
  );
  await check(
    'schedule_event',
    await trx
      .selectFrom('schedule_event')
      .innerJoin('schedule_group', 'schedule_group.id', 'schedule_event.group_id')
      .select('schedule_event.id')
      .where('schedule_event.id', 'in', some(ids.schedule_event))
      .where('schedule_group.simulado_id', '<>', simuladoId)
      .execute()
  );
  return conflicts;
}

/**
 * Carrega o conteúdo de cada simulado (catálogo, edital, cronograma, TAF, matérias, tópicos, questões e redação) a
 * partir de `seeds/data/<simulado>`. Sem `--simulado`, carrega todas as pastas. Pode rodar de novo: cada linha é
 * inserida ou atualizada pelo id.
 *
 * Atenção: rodar de novo **sobrescreve** as linhas com o mesmo id que foram editadas no banco. Linhas criadas só
 * no banco (ids novos) não são tocadas. Um id que já pertence a outro simulado aborta a carga (nada é gravado).
 */
export default async function seedContent(db: Kysely<DB>, options: Record<string, string> = {}): Promise<void> {
  const simuladoIds = options.simulado ? options.simulado.split(',') : listSimuladoFolders();
  for (const simuladoId of simuladoIds) {
    console.info(`  simulado: ${simuladoId}`);
    await seedSimulado(db, simuladoId);
  }
}

async function seedSimulado(db: Kysely<DB>, simuladoId: string): Promise<void> {
  const { simulado, notice, schedule, essay, subjects, questions } = loadContentFiles(simuladoId);
  const examQuestions = new Map(
    notice.provaObjetiva.distribuicao.map((item, index) => [item.materia, { ...item, index }])
  );

  await db.transaction().execute(async (trx) => {
    // Catálogo
    const catalog = {
      name: simulado.nome,
      short_name: simulado.nomeCurto,
      description: simulado.descricao,
      icon: simulado.icone ?? null,
      position: simulado.posicao ?? 0,
      is_active: simulado.ativo ?? true,
      rules: json(simulado.regras),
    };
    await trx
      .insertInto('simulado')
      .values({ id: simuladoId, ...catalog })
      .onConflict((oc) => oc.column('id').doUpdateSet(catalog))
      .execute();

    const conflicts = await findForeignIds(trx, simuladoId, {
      area: notice.provaObjetiva.areas.map((area) => area.id),
      subject: subjects.map((subject) => subject.id),
      topic: subjects.flatMap((subject) => subject.topicos.map((topic) => topic.id)),
      question: questions.map((question) => question.id),
      schedule_group: schedule.grupos.map((group) => group.id),
      schedule_event: schedule.grupos.flatMap((group) => group.eventos.map((event) => event.id)),
      taf_test: notice.taf.testes.map((test) => test.id),
      essay_theme: essay?.temas.map((theme) => theme.id) ?? [],
    });
    if (conflicts.length > 0) {
      throw new Error(
        `Ids do simulado "${simuladoId}" já pertencem a outro simulado (use um prefixo, ex.: ${simuladoId}-...):\n  ${conflicts.join('\n  ')}`
      );
    }

    // Áreas de conhecimento
    for (const [position, area] of notice.provaObjetiva.areas.entries()) {
      await trx
        .insertInto('area')
        .values({ id: area.id, simulado_id: simuladoId, name: area.nome, position })
        .onConflict((oc) => oc.column('id').doUpdateSet({ name: area.nome, position }))
        .execute();
    }

    // Matérias e tópicos
    for (const subject of subjects) {
      const distribution = examQuestions.get(subject.id);
      const values = {
        simulado_id: simuladoId,
        area_id: subject.area,
        name: subject.nome,
        exam_questions: distribution?.questoes ?? subject.questoesNaProva,
        position: distribution?.index ?? 99,
        edital_content: subject.conteudoEdital,
        overview: subject.visaoGeral,
        tips: json(subject.dicas),
        study_links: json(subject.fontesEstudo),
      };
      await trx
        .insertInto('subject')
        .values({ id: subject.id, ...values })
        .onConflict((oc) => oc.column('id').doUpdateSet(values))
        .execute();

      for (const [position, topic] of subject.topicos.entries()) {
        const topicValues = {
          subject_id: subject.id,
          position,
          title: topic.titulo,
          is_hot: topic.maisCobrado,
          summary: topic.resumo,
          key_points: json(topic.pontosChave),
          traps: json(topic.pegadinhas),
          legal_refs: json(topic.referencias),
        };
        await trx
          .insertInto('topic')
          .values({ id: topic.id, ...topicValues })
          .onConflict((oc) => oc.column('id').doUpdateSet(topicValues))
          .execute();
      }
    }
    console.info(`  matérias: ${subjects.length}, tópicos: ${subjects.reduce((sum, s) => sum + s.topicos.length, 0)}`);

    // Questões (em lotes)
    const rows = questions.map((question) => ({
      id: question.id,
      subject_id: question.materia,
      topic_id: question.topico,
      statement: question.enunciado,
      alternatives: json(question.alternativas),
      correct_option: question.correta,
      explanation: question.comentario,
      source: question.fonte,
      difficulty: question.dificuldade as eDifficulty,
    }));
    for (let start = 0; start < rows.length; start += 100) {
      await trx
        .insertInto('question')
        .values(rows.slice(start, start + 100))
        .onConflict((oc) =>
          oc.column('id').doUpdateSet((eb) => ({
            subject_id: eb.ref('excluded.subject_id'),
            topic_id: eb.ref('excluded.topic_id'),
            statement: eb.ref('excluded.statement'),
            alternatives: eb.ref('excluded.alternatives'),
            correct_option: eb.ref('excluded.correct_option'),
            explanation: eb.ref('excluded.explanation'),
            source: eb.ref('excluded.source'),
            difficulty: eb.ref('excluded.difficulty'),
          }))
        )
        .execute();
    }
    console.info(`  questões: ${rows.length}`);

    // Concurso (uma linha por simulado)
    const contest = {
      title: notice.titulo,
      notice_code: notice.edital,
      organ: notice.orgao,
      board: notice.banca,
      board_site: notice.siteBanca,
      role: notice.cargo,
      role_code: notice.codigoCargo,
      vacancies: notice.vagas,
      salary: notice.remuneracao,
      food_allowance: notice.auxilioAlimentacao,
      fee: notice.taxa,
      education: notice.escolaridade,
      validity: notice.validade,
      exam_date: notice.dataProva,
      exam_duration_hours: notice.duracaoProvaHoras,
      vacancy_notes: json(notice.observacoesVagas),
      exam_cities: json(notice.cidadesProva),
      requirements: json(notice.requisitos),
      phases: json(notice.fases),
      objective_rules: json({
        totalQuestoes: notice.provaObjetiva.totalQuestoes,
        alternativas: notice.provaObjetiva.alternativas,
        valorQuestao: notice.provaObjetiva.valorQuestao,
        criterioAprovacao: notice.provaObjetiva.criterioAprovacao,
        observacao: notice.provaObjetiva.observacao,
      }),
      essay_rules: json(notice.redacao),
      final_score: json(notice.notaFinal),
      taf_info: json({ local: notice.taf.local, observacoes: notice.taf.observacoes }),
      schedule_notice: schedule.aviso,
    };
    await trx
      .insertInto('contest')
      .values({ simulado_id: simuladoId, ...contest })
      .onConflict((oc) => oc.column('simulado_id').doUpdateSet(contest))
      .execute();

    // TAF
    for (const [position, test] of notice.taf.testes.entries()) {
      const values = {
        simulado_id: simuladoId,
        name: test.nome,
        audience: test.publico,
        description: test.descricao,
        unit: test.unidade,
        score_table: json(test.tabela),
        position,
      };
      await trx
        .insertInto('taf_test')
        .values({ id: test.id, ...values })
        .onConflict((oc) => oc.column('id').doUpdateSet(values))
        .execute();
    }

    // Cronograma
    for (const [groupPosition, group] of schedule.grupos.entries()) {
      await trx
        .insertInto('schedule_group')
        .values({ id: group.id, simulado_id: simuladoId, title: group.titulo, position: groupPosition })
        .onConflict((oc) => oc.column('id').doUpdateSet({ title: group.titulo, position: groupPosition }))
        .execute();
      for (const [position, event] of group.eventos.entries()) {
        const values = {
          group_id: group.id,
          title: event.titulo,
          starts_on: event.inicio,
          ends_on: event.fim ?? null,
          is_highlight: event.destaque,
          position,
        };
        await trx
          .insertInto('schedule_event')
          .values({ id: event.id, ...values })
          .onConflict((oc) => oc.column('id').doUpdateSet(values))
          .execute();
      }
    }

    // Redação (opcional)
    if (!essay) {
      console.info('  sem redação');
      return;
    }
    const guide = {
      guidelines: json(essay.orientacoes),
      criteria: json(essay.criterios),
      tips: json(essay.dicas),
      structure: json(essay.estrutura),
    };
    await trx
      .insertInto('essay_guide')
      .values({ simulado_id: simuladoId, ...guide })
      .onConflict((oc) => oc.column('simulado_id').doUpdateSet(guide))
      .execute();
    for (const [position, theme] of essay.temas.entries()) {
      const values = {
        simulado_id: simuladoId,
        title: theme.titulo,
        axis: theme.eixo,
        proposal: theme.proposta,
        motivating_texts: json(theme.textosMotivadores),
        position,
      };
      await trx
        .insertInto('essay_theme')
        .values({ id: theme.id, ...values })
        .onConflict((oc) => oc.column('id').doUpdateSet(values))
        .execute();
    }
  });
}
