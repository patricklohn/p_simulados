import styled from 'styled-components';
import { BOTTOM_NAV_OFFSET, TOPBAR_OFFSET } from '@components/app-shell';
import { media } from '@styles/breakpoints';

/** Abaixo desta largura os botões da navegação da prova ficam só com o ícone. */
const NARROW = '@media (max-width: 359px)';

export const TopBar = styled.div`
  position: sticky;
  /* Logo abaixo da barra do topo do celular, que cresce com o notch */
  top: ${TOPBAR_OFFSET};
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space[3]};
  min-width: 0;
  margin: -${({ theme }) => theme.space[4]} -${({ theme }) => theme.space[4]} ${({ theme }) => theme.space[4]};
  padding: ${({ theme }) => theme.space[3]} ${({ theme }) => theme.space[4]};
  background: ${({ theme }) => theme.colors.background};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  font-size: ${({ theme }) => theme.font.size.sm};

  ${media.md} {
    margin: -${({ theme }) => theme.space[6]} -${({ theme }) => theme.space[6]} ${({ theme }) => theme.space[5]};
    padding: ${({ theme }) => theme.space[3]} ${({ theme }) => theme.space[6]};
  }

  ${media.lg} {
    top: 0;
    margin: -${({ theme }) => theme.space[8]} -${({ theme }) => theme.space[8]} ${({ theme }) => theme.space[6]};
    padding: ${({ theme }) => theme.space[4]} ${({ theme }) => theme.space[8]};
  }
`;

/** Título da prova: corta com reticências para nunca empurrar o cronômetro para fora. */
export const Title = styled.div`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  span {
    color: ${({ theme }) => theme.colors.textMuted};
  }
`;

export const Timer = styled.span<{ $isLow: boolean }>`
  display: inline-flex;
  flex-shrink: 0;
  white-space: nowrap;
  align-items: center;
  gap: ${({ theme }) => theme.space[1]};
  padding: ${({ theme }) => `${theme.space[1]} ${theme.space[3]}`};
  border-radius: ${({ theme }) => theme.radius.pill};
  font-size: ${({ theme }) => theme.font.size.md};
  font-weight: ${({ theme }) => theme.font.weight.semibold};
  font-variant-numeric: tabular-nums;
  color: ${({ theme, $isLow }) => ($isLow ? theme.colors.danger : theme.colors.primary)} !important;
  background: ${({ theme, $isLow }) => ($isLow ? theme.colors.dangerSoft : theme.colors.primarySoft)};
`;

export const Layout = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[5]};

  ${media.lg} {
    grid-template-columns: 1fr 300px;
    align-items: start;
  }
`;

export const Main = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[5]};
  min-width: 0;
`;

/**
 * Navegação da prova. No celular fica grudada embaixo, logo acima da barra de navegação do app (alcance do
 * polegar), em quatro colunas que sempre cabem: anterior, marcar, cartão-resposta e próxima.
 */
export const Nav = styled.div`
  position: sticky;
  bottom: ${BOTTOM_NAV_OFFSET};
  z-index: 4;
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr) minmax(0, 1.4fr);
  gap: ${({ theme }) => theme.space[2]};
  margin: 0 -${({ theme }) => theme.space[4]};
  padding: ${({ theme }) => `${theme.space[2]} ${theme.space[4]}`};
  background: ${({ theme }) => theme.colors.background};
  border-top: 1px solid ${({ theme }) => theme.colors.border};

  button {
    min-width: 44px;
    padding: 0 ${({ theme }) => theme.space[3]};
    white-space: nowrap;
  }

  ${media.md} {
    margin: 0 -${({ theme }) => theme.space[6]};
    padding: ${({ theme }) => `${theme.space[3]} ${theme.space[6]}`};
  }

  ${media.lg} {
    position: static;
    display: flex;
    justify-content: space-between;
    margin: 0;
    padding: 0;
    border-top: 0;
    background: transparent;
  }
`;

/** Texto do botão: some nas telas bem estreitas (o botão mantém o `aria-label`). */
export const NavLabel = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  ${NARROW} {
    display: none;
  }
`;

/** Texto que só aparece a partir do tablet: no celular "Anterior" e "Revisar" ficam só com o ícone. */
export const WideLabel = styled.span`
  display: none;

  ${media.md} {
    display: inline;
    white-space: nowrap;
  }
`;

/** Botão do cartão-resposta: só no celular e tablet (no desktop o cartão fica ao lado). */
export const GridButtonSlot = styled.div`
  display: contents;

  ${media.lg} {
    display: none;
  }
`;

export const Side = styled.aside`
  display: none;

  ${media.lg} {
    display: block;
    position: sticky;
    top: 88px;
  }
`;

export const SideCard = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[4]};
  padding: ${({ theme }) => theme.space[4]};
  border-radius: ${({ theme }) => theme.radius.lg};
  border: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.surface};

  small {
    font-size: ${({ theme }) => theme.font.size.xs};
    color: ${({ theme }) => theme.colors.textMuted};
    line-height: 1.5;
  }
`;

export const SaveStatus = styled.p<{ $isError: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]};
  font-size: ${({ theme }) => theme.font.size.xs};
  color: ${({ theme, $isError }) => ($isError ? theme.colors.warning : theme.colors.textMuted)};
`;
