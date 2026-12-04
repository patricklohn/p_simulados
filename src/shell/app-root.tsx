'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Spinner } from '@components/spinner';
import { useAuth } from '@contexts/auth';
import { ContentProvider } from '@contexts/content';
import { SimuladoProvider, useSimulado } from '@contexts/simulado';
import { StudyProgressProvider } from '@contexts/study-progress';
import { MainLayout } from './main-layout';
import { Providers } from './providers';
import { PUBLIC_ROUTES, ROUTES } from './routes';
import { SimuladoWaiting } from './simulado-waiting';
import { FullScreen } from './styles';

function SessionLoading() {
  return (
    <FullScreen>
      <Spinner size={32} label="Abrindo sua sessão" />
    </FullScreen>
  );
}

/**
 * Conteúdo e progresso do simulado em uso. Trocar de simulado monta tudo de novo (`key`). Sem simulado liberado,
 * mostra a tela de espera.
 */
function SimuladoContent({ children }: { children: ReactNode }) {
  const { current, isReady } = useSimulado();
  if (!current) return <SimuladoWaiting />;
  if (!isReady) return <Spinner size={32} label="Abrindo o simulado" />;
  return (
    <ContentProvider key={current.id}>
      <StudyProgressProvider>{children}</StudyProgressProvider>
    </ContentProvider>
  );
}

/**
 * Decide o que mostrar: login e cadastro ficam abertos (e quem já entrou vai para o início); as demais telas
 * exigem sessão e recebem o conteúdo do banco e o progresso do usuário.
 */
function Gate({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const isPublic = PUBLIC_ROUTES.includes(pathname);

  useEffect(() => {
    if (status === 'anonymous' && !isPublic) router.replace(ROUTES.login);
    if (status === 'authenticated' && isPublic) router.replace(ROUTES.home);
  }, [status, isPublic, router]);

  if (status === 'loading') return <SessionLoading />;
  if (isPublic) return status === 'anonymous' ? <>{children}</> : <SessionLoading />;
  if (status === 'anonymous') return <SessionLoading />;

  return (
    <SimuladoProvider>
      <MainLayout>
        <SimuladoContent>{children}</SimuladoContent>
      </MainLayout>
    </SimuladoProvider>
  );
}

/** Registra o service worker (só em produção, para não atrapalhar o hot reload). */
function useServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
}

/** Providers, controle de acesso e moldura do app. */
export function AppRoot({ children }: { children: ReactNode }) {
  useServiceWorker();
  return (
    <Providers>
      <Gate>{children}</Gate>
    </Providers>
  );
}
