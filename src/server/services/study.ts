import 'server-only';
import { getDb } from '@/database/db/kysely';
import { HTTP_STATUS, ServiceError } from '../errors';

/** Tópicos marcados como estudados, dentro de um simulado. */
export class StudyService {
  static async doneTopics(userUuid: string, simuladoId: string): Promise<string[]> {
    const rows = await getDb()
      .selectFrom('study_topic')
      .innerJoin('topic', 'topic.id', 'study_topic.topic_id')
      .innerJoin('subject', 'subject.id', 'topic.subject_id')
      .select('study_topic.topic_id')
      .where('study_topic.user_uuid', '=', userUuid)
      .where('subject.simulado_id', '=', simuladoId)
      .execute();
    return rows.map((row) => row.topic_id);
  }

  /**
   * Marca ou desmarca um tópico do simulado.
   *
   * @throws {ServiceError} 404 `TOPIC_NOT_FOUND`
   */
  static async setTopic(userUuid: string, simuladoId: string, topicId: string, isDone: boolean): Promise<void> {
    const db = getDb();
    const topic = await db
      .selectFrom('topic')
      .innerJoin('subject', 'subject.id', 'topic.subject_id')
      .select('topic.id')
      .where('topic.id', '=', topicId)
      .where('subject.simulado_id', '=', simuladoId)
      .executeTakeFirst();
    if (!topic) {
      throw new ServiceError(HTTP_STATUS.notFound, 'TOPIC_NOT_FOUND', 'Tópico não encontrado.');
    }
    if (!isDone) {
      await db.deleteFrom('study_topic').where('user_uuid', '=', userUuid).where('topic_id', '=', topicId).execute();
      return;
    }
    await db
      .insertInto('study_topic')
      .values({ user_uuid: userUuid, topic_id: topicId })
      .onConflict((oc) => oc.columns(['user_uuid', 'topic_id']).doNothing())
      .execute();
  }
}
