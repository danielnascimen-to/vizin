import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ToastProvider } from './ToastContext';
import { useToast } from './useToast';

function TriggerButton() {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.success('Negócio salvo com sucesso!')}>
      Disparar Toast
    </button>
  );
}

describe('ToastProvider', () => {
  it('exibe toast global e permite fechar manualmente', () => {
    render(
      <ToastProvider>
        <TriggerButton />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Disparar Toast' }));
    expect(screen.getByText('Negócio salvo com sucesso!')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Fechar alerta' }));
    expect(screen.queryByText('Negócio salvo com sucesso!')).not.toBeInTheDocument();
  });
});
