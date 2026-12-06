'use client';

import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi, refreshSession, type iLoginInput, type iRegisterInput } from '@services/api';
import { sessionStore } from '@services/session-store';
import { simuladoStore } from '@services/simulado-store';
import type { iMeDetails } from '@/types/auth';
import type { iUserSimulado } from '@/types/simulado';

export type tAuthStatus = 'loading' | 'authenticated' | 'anonymous';

interface iAuthContext {
  status: tAuthStatus;
  /** Usuário com os simulados que pediu (e o status de cada um). */
  me: iMeDetails | null;
  login: (input: iLoginInput) => Promise<void>;
  /** Cria o cadastro (fica aguardando liberação; não entra). */
  register: (input: iRegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  /** Atualiza a lista de simulados do usuário (ex.: depois de pedir acesso a um novo). */
  setSimulados: (simulados: iUserSimulado[]) => void;
  /** Busca de novo o `/auth/eu` (ex.: conferir se um simulado foi liberado). */
  reloadMe: () => Promise<void>;
}

/** Intervalo mínimo entre duas conferências do `/auth/eu` ao voltar para o app. */
const ME_RECHECK_MS = 30_000;

const AuthContext = createContext<iAuthContext | null>(null);

/**
 * Sessão do usuário. Ao abrir o app, tenta renovar pelo cookie httpOnly; se der certo, carrega o `/auth/eu`.
 * Se a renovação falhar em qualquer momento, volta para anônimo.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<tAuthStatus>('loading');
  const [me, setMe] = useState<iMeDetails | null>(null);
  const queryClient = useQueryClient();

  const loadMe = useCallback(async () => {
    setMe(await authApi.me());
    setStatus('authenticated');
  }, []);

  useEffect(() => {
    let isActive = true;
    refreshSession()
      .then((isRefreshed) => (isRefreshed ? loadMe() : setStatus('anonymous')))
      .catch(() => isActive && setStatus('anonymous'));

    const unsubscribe = sessionStore.subscribe((token) => {
      if (!token) {
        setMe(null);
        setStatus('anonymous');
      }
    });
    return () => {
      isActive = false;
      unsubscribe();
    };
  }, [loadMe]);

  // Ao voltar para a aba ou para o app instalado, confere de novo os simulados (liberações feitas no banco).
  useEffect(() => {
    if (status !== 'authenticated') return;
    let lastCheck = Date.now();
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || Date.now() - lastCheck < ME_RECHECK_MS) return;
      lastCheck = Date.now();
      authApi
        .me()
        .then(setMe)
        .catch(() => undefined);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [status]);

  const login = useCallback(
    async (input: iLoginInput) => {
      await authApi.login(input);
      await loadMe();
    },
    [loadMe]
  );

  const register = useCallback(async (input: iRegisterInput) => {
    await authApi.register(input);
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    simuladoStore.set(null);
    queryClient.clear();
  }, [queryClient]);

  const setSimulados = useCallback((simulados: iUserSimulado[]) => {
    setMe((current) => (current ? { ...current, simulados } : current));
  }, []);

  const value = useMemo(
    () => ({ status, me, login, register, logout, setSimulados, reloadMe: loadMe }),
    [status, me, login, register, logout, setSimulados, loadMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Sessão atual. Use dentro do {@link AuthProvider}. */
export function useAuth(): iAuthContext {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth precisa estar dentro do AuthProvider');
  }
  return context;
}
