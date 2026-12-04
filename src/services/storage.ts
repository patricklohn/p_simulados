/** Prefixo de todas as chaves do app no localStorage. */
export const STORAGE_PREFIX = 'p-simulados:';

/** Prefixo antigo (app só do PMSC): lido uma vez e migrado para o novo, para não perder rascunhos e tema. */
export const LEGACY_STORAGE_PREFIX = 'pmsc-simulado:';

const PREFIX = STORAGE_PREFIX;

/** Valor bruto da chave; se só existir com o prefixo antigo, move para o novo. */
export function readRawStorage(fullKey: string): string | null {
  const value = window.localStorage.getItem(fullKey);
  if (value !== null || !fullKey.startsWith(STORAGE_PREFIX)) return value;
  const legacyKey = LEGACY_STORAGE_PREFIX + fullKey.slice(STORAGE_PREFIX.length);
  const legacy = window.localStorage.getItem(legacyKey);
  if (legacy !== null) {
    try {
      window.localStorage.setItem(fullKey, legacy);
      window.localStorage.removeItem(legacyKey);
    } catch {
      // Storage cheio ou bloqueado: segue lendo do antigo
    }
  }
  return legacy;
}

/**
 * Lê um JSON do localStorage. Devolve `fallback` se não existir, estiver corrompido ou o storage estiver bloqueado.
 */
export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = readRawStorage(PREFIX + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

/** Grava um JSON no localStorage. Sem storage (aba privada), o dado vale só nesta sessão. */
export function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage indisponível ou cheio: segue sem persistir
  }
}

export function removeStorage(key: string): void {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    // Storage indisponível
  }
}
