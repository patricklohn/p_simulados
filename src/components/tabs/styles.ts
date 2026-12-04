import styled from 'styled-components';
import { media } from '@styles/breakpoints';

/**
 * No celular as abas viram uma grade que quebra linha (nada de rolagem lateral escondida ou aba cortada na borda);
 * a partir de 768px, uma linha só.
 */
export const TabList = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 120px), 1fr));
  gap: ${({ theme }) => theme.space[1]};
  margin-bottom: ${({ theme }) => theme.space[5]};
  padding: 4px;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};

  ${media.md} {
    display: flex;
  }
`;

export const Tab = styled.button<{ $isActive: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.space[2]};
  min-width: 0;
  min-height: 40px;
  padding: ${({ theme }) => `${theme.space[1]} ${theme.space[3]}`};
  border: 0;
  border-radius: ${({ theme }) => theme.radius.sm};
  font: inherit;
  font-size: ${({ theme }) => theme.font.size.sm};
  font-weight: ${({ theme }) => theme.font.weight.medium};
  line-height: 1.25;
  text-align: center;
  overflow-wrap: anywhere;
  cursor: pointer;
  color: ${({ theme, $isActive }) => ($isActive ? theme.colors.primary : theme.colors.textMuted)};
  background: ${({ theme, $isActive }) => ($isActive ? theme.colors.primarySoft : 'transparent')};

  svg {
    flex-shrink: 0;
  }

  ${media.md} {
    flex: 1 0 auto;
    white-space: nowrap;
  }
`;
