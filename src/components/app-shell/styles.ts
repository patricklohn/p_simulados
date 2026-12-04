import Link from 'next/link';
import styled, { css } from 'styled-components';
import { media } from '@styles/breakpoints';

const BOTTOM_NAV_HEIGHT = '64px';

/** Distância do fim da tela até o topo da barra inferior do celular, já com a área do gesto (`safe-area`). */
export const BOTTOM_NAV_OFFSET = `calc(${BOTTOM_NAV_HEIGHT} + env(safe-area-inset-bottom))`;
const SIDEBAR_WIDTH = '248px';

export const Shell = styled.div`
  min-height: 100dvh;

  ${media.lg} {
    display: grid;
    grid-template-columns: ${SIDEBAR_WIDTH} 1fr;
  }
`;

export const Sidebar = styled.aside`
  display: none;

  ${media.lg} {
    position: sticky;
    top: 0;
    height: 100dvh;
    display: flex;
    flex-direction: column;
    gap: ${({ theme }) => theme.space[6]};
    padding: ${({ theme }) => `${theme.space[6]} ${theme.space[4]}`};
    background: ${({ theme }) => theme.colors.surface};
    border-right: 1px solid ${({ theme }) => theme.colors.border};
  }
`;

export const SidebarNav = styled.nav`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[1]};
  flex: 1;
  overflow-y: auto;
`;

const sidebarItem = css`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[3]};
  min-height: ${({ theme }) => theme.touchTarget};
  padding: 0 ${({ theme }) => theme.space[3]};
  border: 0;
  border-radius: ${({ theme }) => theme.radius.md};
  background: transparent;
  color: ${({ theme }) => theme.colors.textMuted};
  font-weight: ${({ theme }) => theme.font.weight.medium};
  text-decoration: none;
  cursor: pointer;
  width: 100%;

  svg {
    font-size: 1.25rem;
  }

  &:hover {
    color: ${({ theme }) => theme.colors.text};
    background: ${({ theme }) => theme.colors.background};
  }

  &[aria-current='page'] {
    color: ${({ theme }) => theme.colors.primary};
    background: ${({ theme }) => theme.colors.primarySoft};
  }
`;

export const SidebarLink = styled(Link)`
  ${sidebarItem}
`;

export const SidebarButton = styled.button`
  ${sidebarItem}
`;

export const UserName = styled.span`
  padding: 0 ${({ theme }) => theme.space[3]};
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.colors.textMuted};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const SidebarFooter = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]};
`;

/** Altura da barra do topo no celular (sem a área do notch). Telas com barra grudada embaixo dela usam `TOPBAR_OFFSET`. */
export const MOBILE_TOPBAR_HEIGHT = '61px';

/** Distância do topo da tela até o fim da barra do celular, já com o notch (`safe-area-inset-top`). */
export const TOPBAR_OFFSET = `calc(${MOBILE_TOPBAR_HEIGHT} + env(safe-area-inset-top))`;

export const MobileTopBar = styled.header`
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space[2]};
  box-sizing: border-box;
  height: ${TOPBAR_OFFSET};
  padding: env(safe-area-inset-top) ${({ theme }) => theme.space[3]} 0 ${({ theme }) => theme.space[4]};
  background: ${({ theme }) => theme.colors.surface};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};

  ${media.lg} {
    display: none;
  }
`;

/** Lado esquerdo: encolhe (com reticências) para nunca empurrar as ações para fora da tela. */
export const MobileBrand = styled.div`
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
`;

export const MobileActions = styled.div`
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: ${({ theme }) => theme.space[1]};
`;

export const Main = styled.main`
  padding-bottom: calc(${BOTTOM_NAV_HEIGHT} + env(safe-area-inset-bottom));

  ${media.lg} {
    padding-bottom: 0;
  }
`;

export const Content = styled.div`
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.space[4]};

  ${media.md} {
    padding: ${({ theme }) => theme.space[6]};
  }

  ${media.lg} {
    padding: ${({ theme }) => `${theme.space[8]} ${theme.space[8]}`};
  }
`;

export const BottomNav = styled.nav`
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 10;
  display: flex;
  height: calc(${BOTTOM_NAV_HEIGHT} + env(safe-area-inset-bottom));
  padding-bottom: env(safe-area-inset-bottom);
  background: ${({ theme }) => theme.colors.surface};
  border-top: 1px solid ${({ theme }) => theme.colors.border};

  ${media.lg} {
    display: none;
  }
`;

export const BottomNavLink = styled(Link)`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  font-size: ${({ theme }) => theme.font.size.xs};
  font-weight: ${({ theme }) => theme.font.weight.medium};
  color: ${({ theme }) => theme.colors.textMuted};
  text-decoration: none;

  svg {
    font-size: 1.35rem;
  }

  &[aria-current='page'] {
    color: ${({ theme }) => theme.colors.primary};
  }
`;
