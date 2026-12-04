import { LuCheck, LuClock, LuLock, LuPlus } from 'react-icons/lu';
import { Button } from '@components/button';
import { StatusBadge } from '@components/status-badge';
import type { iSimuladoInfo, iUserSimulado } from '@/types/simulado';
import { Group, GroupTitle, Item, ItemButton, ItemIcon, ItemText, List } from './styles';

export const DEFAULT_SIMULADO_ICON = '/favicon.svg';

interface iSimuladoPickerProps {
  /** Simulados que o usuário já pediu, com o status do acesso. */
  simulados: iUserSimulado[];
  /** Catálogo completo: os que ele ainda não pediu aparecem para solicitar. */
  catalog: iSimuladoInfo[];
  currentId?: string | null;
  onSelect?: (simuladoId: string) => void;
  onRequest?: (simuladoId: string) => void;
  /** Id do pedido em andamento (mostra o spinner no botão). */
  requestingId?: string | null;
}

function Icon({ simulado }: { simulado: iSimuladoInfo }) {
  return <ItemIcon src={simulado.icon ?? DEFAULT_SIMULADO_ICON} alt="" width={36} height={36} />;
}

function Text({ simulado }: { simulado: iSimuladoInfo }) {
  return (
    <ItemText>
      <strong>{simulado.name}</strong>
      {simulado.description && <span>{simulado.description}</span>}
    </ItemText>
  );
}

/**
 * Lista de simulados em três grupos: liberados (toque para trocar), aguardando liberação e disponíveis para
 * solicitar. Usada no seletor do topo e na tela de espera.
 */
export function SimuladoPicker({
  simulados,
  catalog,
  currentId,
  onSelect,
  onRequest,
  requestingId,
}: iSimuladoPickerProps) {
  const active = simulados.filter((simulado) => simulado.status === 'active');
  const waiting = simulados.filter((simulado) => simulado.status !== 'active');
  const requested = new Set(simulados.map((simulado) => simulado.id));
  const available = catalog.filter((simulado) => !requested.has(simulado.id));

  return (
    <>
      {active.length > 0 && (
        <Group>
          <GroupTitle>Liberados</GroupTitle>
          <List>
            {active.map((simulado) => {
              const isCurrent = simulado.id === currentId;
              return (
                <li key={simulado.id}>
                  <ItemButton
                    type="button"
                    aria-current={isCurrent || undefined}
                    onClick={() => onSelect?.(simulado.id)}
                  >
                    <Icon simulado={simulado} />
                    <Text simulado={simulado} />
                    {isCurrent && <LuCheck aria-label="Simulado atual" />}
                  </ItemButton>
                </li>
              );
            })}
          </List>
        </Group>
      )}

      {waiting.length > 0 && (
        <Group>
          <GroupTitle>Aguardando liberação</GroupTitle>
          <List>
            {waiting.map((simulado) => (
              <Item key={simulado.id}>
                <Icon simulado={simulado} />
                <Text simulado={simulado} />
                {simulado.status === 'blocked' ? (
                  <StatusBadge tone="danger" icon={<LuLock aria-hidden />}>
                    Bloqueado
                  </StatusBadge>
                ) : (
                  <StatusBadge tone="warning" icon={<LuClock aria-hidden />}>
                    Pendente
                  </StatusBadge>
                )}
              </Item>
            ))}
          </List>
        </Group>
      )}

      {available.length > 0 && onRequest && (
        <Group>
          <GroupTitle>Disponíveis</GroupTitle>
          <List>
            {available.map((simulado) => (
              <Item key={simulado.id}>
                <Icon simulado={simulado} />
                <Text simulado={simulado} />
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<LuPlus aria-hidden />}
                  isLoading={requestingId === simulado.id}
                  disabled={Boolean(requestingId)}
                  onClick={() => onRequest(simulado.id)}
                  aria-label={`Solicitar acesso a ${simulado.name}`}
                >
                  Solicitar
                </Button>
              </Item>
            ))}
          </List>
        </Group>
      )}
    </>
  );
}
