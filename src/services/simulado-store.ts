import { readStorage, removeStorage, writeStorage } from './storage';

type tListener = (simuladoId: string | null) => void;

const STORAGE_KEY = 'simulado';

let current: string | null = null;
let isLoaded = false;
const listeners = new Set<tListener>();

/**
 * Simulado escolhido no seletor. Vai no header `x-simulado-id` de toda chamada à API e fica salvo no aparelho (a API
 * também guarda o último usado, para abrir nele em outro aparelho).
 */
export const simuladoStore = {
  get(): string | null {
    if (!isLoaded) {
      isLoaded = true;
      current = typeof window === 'undefined' ? null : readStorage<string | null>(STORAGE_KEY, null);
    }
    return current;
  },

  set(simuladoId: string | null) {
    isLoaded = true;
    if (simuladoId === current) return;
    current = simuladoId;
    if (simuladoId) writeStorage(STORAGE_KEY, simuladoId);
    else removeStorage(STORAGE_KEY);
    listeners.forEach((listener) => listener(simuladoId));
  },

  /**
   * Escuta as trocas de simulado.
   *
   * @returns função que cancela a escuta
   */
  subscribe(listener: tListener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
