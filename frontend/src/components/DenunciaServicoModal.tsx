import { useState, type FormEvent } from 'react';
import { useToast } from '../context/useToast';
import { api, getErrorMessage } from '../services/api';
import type { Servico } from '../types/api';

const MOTIVOS_DENUNCIA = [
  'Suspeita de golpe ou fraude',
  'Conteúdo impróprio ou ofensivo',
  'Informações falsas ou preço enganoso',
  'Produto ou serviço proibido',
  'Spam ou anúncio duplicado',
  'Outro motivo'
];

interface DenunciaServicoModalProps {
  servico: Servico | null;
  onClose: () => void;
  onSuccess?: (msg: string) => void;
}

export function DenunciaServicoModal({
  servico,
  onClose,
  onSuccess
}: DenunciaServicoModalProps) {
  const [motivo, setMotivo] = useState(MOTIVOS_DENUNCIA[0]);
  const [detalhes, setDetalhes] = useState('');
  const [enviando, setEnviando] = useState(false);
  const toast = useToast();
  const [erro, setErro] = useState('');

  if (!servico) return null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!servico) return;

    setEnviando(true);
    setErro('');
    try {
      await api.denunciarServico(servico.id, {
        motivo,
        detalhes: detalhes.trim() || null
      });
      setDetalhes('');
      onSuccess?.(`Denúncia sobre "${servico.titulo}" enviada para a moderação.`);
      onClose();
    } catch (err) {
      const errMsg = getErrorMessage(err);
      setErro(errMsg);
      toast.error(errMsg);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>Denunciar postagem</h2>
            <p className="card-subtitle">
              {servico.titulo} • {servico.nomeNegocio}
            </p>
          </div>
          <button type="button" className="icon-close" onClick={onClose} aria-label="Fechar">
            ✕
          </button>
        </div>

        {erro && <div className="alert alert-error">{erro}</div>}

        <form className="form-stack" onSubmit={handleSubmit}>
          <label>
            Motivo da denúncia
            <select value={motivo} onChange={(e) => setMotivo(e.target.value)}>
              {MOTIVOS_DENUNCIA.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>

          <label>
            Detalhes adicionais (opcional)
            <textarea
              rows={3}
              maxLength={500}
              value={detalhes}
              onChange={(e) => setDetalhes(e.target.value)}
              placeholder="Explique brevemente o que há de irregular nesta postagem..."
            />
          </label>

          <div className="card-actions-row">
            <button type="button" className="btn btn-ghost btn-full" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-danger btn-full" disabled={enviando}>
              {enviando ? 'Enviando...' : 'Enviar denúncia'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
