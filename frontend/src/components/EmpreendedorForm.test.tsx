import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../context/ToastContext';
import type { Empreendedor } from '../types/api';
import { EmpreendedorForm } from './EmpreendedorForm';

const EMP_COM_ENDERECO: Empreendedor = {
  id: 10,
  nome: 'Maria Silva',
  nomeNegocio: 'Ateliê Icaraí',
  ramoAtuacao: 'Artesanato e Decoração',
  telefone: '(21) 99999-0000',
  email: 'contato@atelie.com',
  localizacao: 'Icaraí - Niterói/RJ',
  enderecoCompleto: 'Rua Moreira César, 250',
  exibirEnderecoCompleto: true,
  latitude: -22.9061,
  longitude: -43.1098,
  tipoAtendimento: 'PRESENCIAL',
  instagram: '@atelieicarai',
  sitePortfolio: null,
  imagemUrl: null,
  status: 'APROVADO',
  motivoRejeicao: null,
  usuarioId: 2,
  criadoEm: '2026-12-01T10:00:00'
};

describe('EmpreendedorForm - privacidade de endereço', () => {
  it('limpa enderecoCompleto, latitude e longitude ao trocar para "Apenas bairro"', async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);

    render(
      <ToastProvider>
        <EmpreendedorForm
          editando={EMP_COM_ENDERECO}
          onSubmit={onSubmit}
          onCancel={vi.fn()}
          onError={vi.fn()}
          ramoOptions={['Artesanato e Decoração']}
          localizacaoOptions={['Icaraí - Niterói/RJ']}
        />
      </ToastProvider>
    );

    expect(screen.getByDisplayValue('Rua Moreira César, 250')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Apenas bairro' }));

    expect(screen.queryByDisplayValue('Rua Moreira César, 250')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Salvar e reenviar para moderação' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        exibirEnderecoCompleto: false,
        enderecoCompleto: null,
        latitude: null,
        longitude: null
      })
    );
  });
});
