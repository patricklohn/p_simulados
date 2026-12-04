'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { LuClock } from 'react-icons/lu';
import { Alert } from '@components/alert';
import { AuthLayout } from '@components/auth-layout';
import { Button } from '@components/button';
import { Spinner } from '@components/spinner';
import { useAuth } from '@contexts/auth';
import { CATALOG_QUERY_KEY } from '@contexts/simulado';
import { RegisterForm } from '@forms/register-form';
import { catalogApi } from '@services/api';
import { ROUTES } from '@shell/routes';

/** Cadastro: dados e os simulados escolhidos. Depois de enviado, o usuário espera a liberação manual. */
export function RegisterPage() {
  const { register } = useAuth();
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const catalog = useQuery({ queryKey: CATALOG_QUERY_KEY, queryFn: catalogApi.list, staleTime: 5 * 60_000 });

  if (registeredEmail) {
    return (
      <AuthLayout
        title="Cadastro enviado"
        footer={
          <>
            Já foi liberado? <Link href={ROUTES.login}>Entrar</Link>
          </>
        }
      >
        <Alert tone="success">
          <LuClock aria-hidden /> Recebemos o cadastro de <strong>{registeredEmail}</strong>. Ele e os simulados
          escolhidos estão aguardando liberação; assim que forem aprovados, é só entrar com o e-mail e a senha.
        </Alert>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Criar cadastro"
      subtitle="O acesso é liberado depois da aprovação do cadastro."
      footer={
        <>
          Já tem cadastro? <Link href={ROUTES.login}>Entrar</Link>
        </>
      }
    >
      {catalog.isPending ? (
        <Spinner size={28} label="Carregando simulados" />
      ) : catalog.data && catalog.data.length > 0 ? (
        <RegisterForm
          simulados={catalog.data}
          onSubmit={async ({ name, email, password, simuladoIds }) => {
            await register({ name, email: email.trim().toLowerCase(), password, simuladoIds });
            setRegisteredEmail(email.trim().toLowerCase());
          }}
        />
      ) : (
        <Alert tone="danger">
          Não foi possível carregar os simulados disponíveis.{' '}
          <Button size="sm" variant="ghost" onClick={() => catalog.refetch()}>
            Tentar de novo
          </Button>
        </Alert>
      )}
    </AuthLayout>
  );
}
