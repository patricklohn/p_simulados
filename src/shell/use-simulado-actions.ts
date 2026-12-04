'use client';

import { useCallback } from 'react';
import { useToast } from '@components/toast';
import { useSimulado } from '@contexts/simulado';
import { ApiError } from '@services/api-error';

/** Pedir acesso a um simulado com aviso de sucesso ou erro. */
export function useRequestSimulado() {
  const { requestAccess } = useSimulado();
  const { showToast } = useToast();
  return useCallback(
    async (simuladoId: string) => {
      try {
        await requestAccess(simuladoId);
        showToast('Pedido enviado. Ele fica pendente até o gestor liberar.', 'success');
      } catch (error) {
        showToast(error instanceof ApiError ? error.message : 'Não foi possível enviar o pedido.', 'danger');
      }
    },
    [requestAccess, showToast]
  );
}
