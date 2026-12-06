'use client';

import { useState } from 'react';
import { LuChevronsUpDown } from 'react-icons/lu';
import styled from 'styled-components';
import { Modal } from '@components/modal';
import { DEFAULT_SIMULADO_ICON, SimuladoPicker } from '@components/simulado-picker';
import { useAuth } from '@contexts/auth';
import { useSimulado } from '@contexts/simulado';
import { useRequestSimulado } from './use-simulado-actions';

const Trigger = styled.button`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]};
  min-width: 0;
  max-width: 100%;
  min-height: ${({ theme }) => theme.touchTarget};
  padding: ${({ theme }) => `0 ${theme.space[2]} 0 0`};
  border: 0;
  border-radius: ${({ theme }) => theme.radius.md};
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
  font: inherit;
  cursor: pointer;

  img {
    flex-shrink: 0;
    border-radius: ${({ theme }) => theme.radius.sm};
  }

  > svg {
    flex-shrink: 0;
    color: ${({ theme }) => theme.colors.textMuted};
  }

  &:hover > svg {
    color: ${({ theme }) => theme.colors.primary};
  }
`;

const Label = styled.span`
  display: flex;
  flex-direction: column;
  min-width: 0;
  text-align: left;
  line-height: 1.2;

  small {
    font-size: ${({ theme }) => theme.font.size.xs};
    color: ${({ theme }) => theme.colors.textMuted};
  }

  strong {
    font-size: ${({ theme }) => theme.font.size.md};
    font-weight: ${({ theme }) => theme.font.weight.semibold};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

/**
 * Ícone do simulado atual no canto superior esquerdo. Toque abre a lista para trocar de simulado ou pedir acesso a
 * outro.
 */
export function SimuladoSwitcher() {
  const { simulados, catalog, current, select, requestingId } = useSimulado();
  const request = useRequestSimulado();
  const { reloadMe } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const open = () => {
    setIsOpen(true);
    // Busca de novo os simulados: um pedido pode ter sido liberado no banco desde que o app abriu.
    reloadMe().catch(() => undefined);
  };

  return (
    <>
      <Trigger type="button" onClick={open} aria-haspopup="dialog" aria-label="Trocar de simulado">
        <img src={current?.icon ?? DEFAULT_SIMULADO_ICON} alt="" width={32} height={32} />
        <Label>
          <small>Simulado</small>
          <strong>{current?.shortName ?? 'Escolher'}</strong>
        </Label>
        <LuChevronsUpDown aria-hidden />
      </Trigger>
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Seus simulados">
        <SimuladoPicker
          simulados={simulados}
          catalog={catalog}
          currentId={current?.id}
          requestingId={requestingId}
          onSelect={(simuladoId) => {
            setIsOpen(false);
            select(simuladoId);
          }}
          onRequest={request}
        />
      </Modal>
    </>
  );
}
