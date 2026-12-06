import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmModal } from './ConfirmModal';

describe('ConfirmModal', () => {
  it('não renderiza quando fechado', () => {
    const { container } = render(
      <ConfirmModal
        open={false}
        title="Excluir"
        message="Confirma?"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('exibe confirmação Sim/Não, campo de motivo opcional e dispara callbacks', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const onInputChange = vi.fn();

    render(
      <ConfirmModal
        open
        title="Confirmar exclusão"
        message="Deseja excluir este negócio?"
        inputValue=""
        onInputChange={onInputChange}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    expect(screen.getByText('Confirmar exclusão')).toBeInTheDocument();
    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'Cadastro duplicado' } });
    expect(onInputChange).toHaveBeenCalledWith('Cadastro duplicado');

    fireEvent.click(screen.getByRole('button', { name: 'Sim' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Não' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
