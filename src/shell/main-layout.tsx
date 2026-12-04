'use client';

import { useRouter } from 'next/navigation';
import { useMemo, type ReactNode } from 'react';
import { AppShell } from '@components/app-shell';
import { ThemeToggle } from '@components/theme-toggle';
import { useAuth } from '@contexts/auth';
import { useThemeMode } from '@contexts/theme';
import { AccountMenu } from './account-menu';
import { NAV_ITEMS } from './navigation';
import { ROUTES } from './routes';
import { SimuladoSwitcher } from './simulado-switcher';

/**
 * Moldura das telas logadas: menu lateral (desktop) ou barra inferior (celular). No canto superior esquerdo fica o
 * seletor de simulado; no celular, tema e sair ficam no menu da conta (⋮).
 */
export function MainLayout({ children }: { children: ReactNode }) {
  const { preference, setPreference } = useThemeMode();
  const { me, logout } = useAuth();
  const router = useRouter();
  const onLogout = useMemo(
    () => async () => {
      await logout();
      router.replace(ROUTES.login);
    },
    [logout, router]
  );

  return (
    <AppShell
      items={NAV_ITEMS}
      brand={<SimuladoSwitcher />}
      userName={me?.name}
      sidebarFooter={<ThemeToggle value={preference} onChange={setPreference} isCompact />}
      mobileActions={<AccountMenu userName={me?.name} email={me?.email} onLogout={onLogout} />}
      onLogout={onLogout}
    >
      {children}
    </AppShell>
  );
}
