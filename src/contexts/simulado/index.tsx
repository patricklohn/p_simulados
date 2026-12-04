'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useAuth } from '@contexts/auth';
import { authApi, catalogApi } from '@services/api';
import { simuladoStore } from '@services/simulado-store';
import type { iSimuladoInfo, iUserSimulado } from '@/types/simulado';

export const CATALOG_QUERY_KEY = ['catalog'] as const;

interface iSimuladoContext {
  /** Simulados que o usuário pediu, com o status de cada um. */
  simulados: iUserSimulado[];
  /** Catálogo completo (para pedir acesso a outro). */
  catalog: iSimuladoInfo[];
  /** Simulado em uso; `null` quando nenhum está liberado. */
  current: iUserSimulado | null;
  /** `true` quando o header da API já aponta para o `current` (as telas podem carregar). */
  isReady: boolean;
  /** Troca de simulado: limpa os dados do anterior e volta para o início. */
  select: (simuladoId: string) => void;
  /** Pede acesso a outro simulado (fica pendente até o gestor liberar). */
  requestAccess: (simuladoId: string) => Promise<void>;
  /** Id do pedido em andamento. */
  requestingId: string | null;
}

const SimuladoContext = createContext<iSimuladoContext | null>(null);

/** Primeiro liberado entre: o salvo no aparelho, o último usado (API) e o primeiro da lista. */
export function resolveCurrent(
  simulados: iUserSimulado[],
  storedId: string | null,
  lastId: string | null
): iUserSimulado | null {
  const active = simulados.filter((simulado) => simulado.status === 'active');
  return (
    active.find((simulado) => simulado.id === storedId) ??
    active.find((simulado) => simulado.id === lastId) ??
    active[0] ??
    null
  );
}

/**
 * Simulado (concurso) em uso. O id vai no header de toda chamada à API (`simuladoStore`); trocar de simulado limpa
 * o cache do React Query, e as telas montam de novo com o conteúdo do novo simulado.
 */
export function SimuladoProvider({ children }: { children: ReactNode }) {
  const { me, setSimulados } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();
  const storedId = useSyncExternalStore(simuladoStore.subscribe, simuladoStore.get, () => null);
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const catalogQuery = useQuery({ queryKey: CATALOG_QUERY_KEY, queryFn: catalogApi.list, staleTime: 5 * 60_000 });

  const simulados = useMemo(() => me?.simulados ?? [], [me?.simulados]);
  const current = useMemo(
    () => resolveCurrent(simulados, storedId, me?.lastSimuladoId ?? null),
    [simulados, storedId, me?.lastSimuladoId]
  );

  // O salvo no aparelho não está mais liberado (ou é o primeiro acesso): passa a usar o resolvido
  useEffect(() => {
    if ((current?.id ?? null) !== storedId) simuladoStore.set(current?.id ?? null);
  }, [current, storedId]);

  const select = useCallback(
    (simuladoId: string) => {
      if (simuladoId === simuladoStore.get()) return;
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== CATALOG_QUERY_KEY[0] });
      simuladoStore.set(simuladoId);
      authApi.setCurrentSimulado(simuladoId).catch(() => undefined);
      router.push('/');
    },
    [queryClient, router]
  );

  const requestAccess = useCallback(
    async (simuladoId: string) => {
      setRequestingId(simuladoId);
      try {
        const { simulados: updated } = await catalogApi.request(simuladoId);
        setSimulados(updated);
      } finally {
        setRequestingId(null);
      }
    },
    [setSimulados]
  );

  const value = useMemo(
    () => ({
      simulados,
      catalog: catalogQuery.data ?? [],
      current,
      isReady: Boolean(current) && current?.id === storedId,
      select,
      requestAccess,
      requestingId,
    }),
    [simulados, catalogQuery.data, current, storedId, select, requestAccess, requestingId]
  );

  return <SimuladoContext.Provider value={value}>{children}</SimuladoContext.Provider>;
}

/** Simulado em uso. Use dentro do {@link SimuladoProvider}. */
export function useSimulado(): iSimuladoContext {
  const context = useContext(SimuladoContext);
  if (!context) {
    throw new Error('useSimulado precisa estar dentro do SimuladoProvider');
  }
  return context;
}
