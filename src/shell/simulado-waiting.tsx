'use client';

import { useState } from 'react';
import { LuClock, LuRefreshCw } from 'react-icons/lu';
import styled from 'styled-components';
import { Button } from '@components/button';
import { EmptyState } from '@components/empty-state';
import { SimuladoPicker } from '@components/simulado-picker';
import { useAuth } from '@contexts/auth';
import { useSimulado } from '@contexts/simulado';
import { useRequestSimulado } from './use-simulado-actions';

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[6]};
  width: 100%;
  max-width: 560px;
  margin: 0 auto;
`;

/** Usuário liberado, mas sem nenhum simulado liberado ainda: mostra os pedidos e deixa pedir outros. */
export function SimuladoWaiting() {
  const { reloadMe } = useAuth();
  const { simulados, catalog, requestingId } = useSimulado();
  const request = useRequestSimulado();
  const [isChecking, setIsChecking] = useState(false);
  const hasPending = simulados.some((simulado) => simulado.status === 'pending');

  return (
    <Wrapper>
      <EmptyState
        icon={<LuClock />}
        title={hasPending ? 'Aguardando liberação do simulado' : 'Escolha um simulado'}
        description={
          hasPending
            ? 'Seu pedido foi recebido. Assim que o gestor liberar, o conteúdo aparece aqui.'
            : 'Peça acesso a um dos simulados abaixo. Ele fica pendente até o gestor liberar.'
        }
        action={
          hasPending ? (
            <Button
              variant="secondary"
              icon={<LuRefreshCw aria-hidden />}
              isLoading={isChecking}
              onClick={async () => {
                setIsChecking(true);
                await reloadMe()
                  .catch(() => undefined)
                  .finally(() => setIsChecking(false));
              }}
            >
              Verificar de novo
            </Button>
          ) : undefined
        }
      />
      <div>
        <SimuladoPicker simulados={simulados} catalog={catalog} requestingId={requestingId} onRequest={request} />
      </div>
    </Wrapper>
  );
}
