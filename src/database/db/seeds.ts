import * as path from 'node:path';
import type { Kysely } from 'kysely';
import { getDb } from './kysely';
import type { DB } from './model';

/** Opções `--chave=valor` da linha de comando (ex.: `--simulado=pmsc`). */
export type tSeedOptions = Record<string, string>;

type tSeedModule = { default: (db: Kysely<DB>, options: tSeedOptions) => Promise<void> };

/**
 * `pnpm migrate:seed <nome> [--opcao=valor]`: roda seeds de `src/database/seeds`.
 *
 * @example
 * pnpm migrate:seed 01_content                 # todos os simulados de seeds/data
 * pnpm migrate:seed 01_content --simulado=pmsc # só um
 */
async function runSeed() {
  const args = process.argv.slice(2);
  const seedNames = args.filter((arg) => !arg.startsWith('--'));
  const options: tSeedOptions = Object.fromEntries(
    args
      .filter((arg) => arg.startsWith('--'))
      .map((arg) => {
        const [key, ...value] = arg.slice(2).split('=');
        return [key, value.join('=')];
      })
  );
  if (seedNames.length === 0) {
    console.error('❌ Informe ao menos um seed. Ex: pnpm migrate:seed 01_content --simulado=pmsc');
    process.exit(1);
  }

  const db = getDb();
  try {
    for (const seedName of seedNames) {
      const seedPath = path.join(import.meta.dirname, `../seeds/${seedName}.ts`);
      let seedModule: tSeedModule;
      try {
        seedModule = await import(seedPath);
      } catch {
        console.error(`❌ Seed "${seedName}" não encontrado em: ${seedPath}`);
        process.exit(1);
      }
      if (typeof seedModule.default !== 'function') {
        console.error(`❌ Seed "${seedName}" não exporta uma função default`);
        process.exit(1);
      }
      console.info(`🌱 Rodando seed: ${seedName}`);
      await seedModule.default(db, options);
      console.info(`✅ Seed "${seedName}" concluído`);
    }
  } finally {
    await db.destroy();
  }
}

runSeed().catch((err) => {
  console.error('❌ Falha ao rodar seed:', err);
  process.exit(1);
});
