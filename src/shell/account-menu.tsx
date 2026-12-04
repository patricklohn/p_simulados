'use client';

import { useState } from 'react';
import { LuEllipsisVertical, LuLogOut } from 'react-icons/lu';
import styled from 'styled-components';
import { Button, IconButton } from '@components/button';
import { Modal } from '@components/modal';
import { ThemeToggle } from '@components/theme-toggle';
import { useThemeMode } from '@contexts/theme';

const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[5]};
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[2]};

  > span {
    font-size: ${({ theme }) => theme.font.size.sm};
    color: ${({ theme }) => theme.colors.textMuted};
  }
`;

const UserLine = styled.p`
  margin: 0;
  overflow-wrap: anywhere;

  small {
    display: block;
    color: ${({ theme }) => theme.colors.textMuted};
  }
`;

interface iAccountMenuProps {
  userName?: string;
  email?: string;
  onLogout: () => void;
}

/** Menu da conta no celular (⋮): tema e sair. Libera espaço no topo para o seletor de simulado. */
export function AccountMenu({ userName, email, onLogout }: iAccountMenuProps) {
  const { preference, setPreference } = useThemeMode();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <IconButton aria-label="Menu da conta" aria-haspopup="dialog" onClick={() => setIsOpen(true)}>
        <LuEllipsisVertical />
      </IconButton>
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Sua conta">
        <Body>
          {userName && (
            <UserLine>
              <strong>{userName}</strong>
              {email && <small>{email}</small>}
            </UserLine>
          )}
          <Field>
            <span>Tema</span>
            <ThemeToggle value={preference} onChange={setPreference} />
          </Field>
          <Button
            variant="secondary"
            icon={<LuLogOut aria-hidden />}
            isFullWidth
            onClick={() => {
              setIsOpen(false);
              onLogout();
            }}
          >
            Sair
          </Button>
        </Body>
      </Modal>
    </>
  );
}
