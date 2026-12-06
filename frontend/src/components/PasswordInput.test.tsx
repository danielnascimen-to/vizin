import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PasswordInput } from './PasswordInput';

describe('PasswordInput', () => {
  it('alterna visibilidade da senha ao clicar no botão de olho', () => {
    render(<PasswordInput placeholder="Sua senha" defaultValue="Segredo@123" />);

    const input = screen.getByPlaceholderText('Sua senha') as HTMLInputElement;
    expect(input.type).toBe('password');

    const btnMostrar = screen.getByRole('button', { name: 'Mostrar senha' });
    fireEvent.click(btnMostrar);
    expect(input.type).toBe('text');

    const btnOcultar = screen.getByRole('button', { name: 'Ocultar senha' });
    fireEvent.click(btnOcultar);
    expect(input.type).toBe('password');
  });
});
