import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithTheme } from '@tests/render-with-providers';
import { RegisterForm } from '.';

describe('RegisterForm', () => {
  const SIMULADOS = [
    { id: 'pmsc', name: 'Soldado PMSC 2026', shortName: 'PMSC', description: '', icon: null },
    { id: 'pf', name: 'Agente PF', shortName: 'PF', description: '', icon: null },
  ];

  it('exige senhas iguais e ao menos um simulado, e envia nome, e-mail, senha e simulados', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderWithTheme(<RegisterForm simulados={SIMULADOS} onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText('Seu nome'), 'Ana Souza');
    await userEvent.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com.br');
    await userEvent.type(screen.getByLabelText('Senha'), 'senha-boa-123');
    await userEvent.type(screen.getByLabelText('Confirme a senha'), 'outra-senha');
    await userEvent.click(screen.getByRole('button', { name: 'Criar cadastro' }));
    expect(await screen.findByText('As senhas não conferem')).toBeInTheDocument();

    await userEvent.clear(screen.getByLabelText('Confirme a senha'));
    await userEvent.type(screen.getByLabelText('Confirme a senha'), 'senha-boa-123');
    await userEvent.click(screen.getByRole('button', { name: 'Criar cadastro' }));
    expect(await screen.findByText('Escolha ao menos um simulado')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('checkbox', { name: /Agente PF/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Criar cadastro' }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Ana Souza',
        email: 'ana@exemplo.com.br',
        password: 'senha-boa-123',
        simuladoIds: ['pf'],
      })
    );
  });

  it('com um simulado só, ele já vem marcado', () => {
    renderWithTheme(<RegisterForm simulados={SIMULADOS.slice(0, 1)} onSubmit={vi.fn()} />);
    expect(screen.getByRole('checkbox', { name: /Soldado PMSC/ })).toBeChecked();
  });
});
