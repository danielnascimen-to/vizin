import { useToast } from '../context/useToast';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../context/useAuth';
import { ConfirmModal } from './ConfirmModal';
import { api, getErrorMessage } from '../services/api';
import type {
  AvaliacaoResumo,
  AvaliacoesListaResponse,
  TipoAvaliacao
} from '../types/api';

interface RatingPillProps {
  resumo?: AvaliacaoResumo;
  onClick: () => void;
}

export function RatingPill({ resumo, onClick }: RatingPillProps) {
  const total = resumo?.total ?? 0;
  const media = resumo?.media ?? 0;
  const tooltip =
    total > 0
      ? `${media.toFixed(1).replace('.', ',')} de 5 (${total} ${total === 1 ? 'avaliação' : 'avaliações'}) — clique para ver e comentar`
      : 'Avaliar e comentar';

  return (
    <button
      type="button"
      className={total > 0 ? 'rating-pill rating-pill-rated' : 'rating-pill'}
      onClick={onClick}
      title={tooltip}
      aria-label={tooltip}
    >
      <span className="rating-star" aria-hidden="true">★</span>
      {total > 0 ? (
        <>
          <strong>{media.toFixed(1).replace('.', ',')}</strong>
          <span className="rating-count">({total})</span>
        </>
      ) : (
        <span className="rating-count">Avaliar</span>
      )}
    </button>
  );
}

interface AvaliacoesModalProps {
  alvo: {
    tipo: TipoAvaliacao;
    id: number;
    titulo: string;
    subtitulo?: string;
    donoUsuarioId?: number | null;
  } | null;
  onClose: () => void;
  onResumoAtualizado?: (alvoId: number, resumo: AvaliacaoResumo) => void;
}

function formatarData(iso?: string): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function AvaliacoesModal({
  alvo,
  onClose,
  onResumoAtualizado
}: AvaliacoesModalProps) {
  const { user, isAuthenticated } = useAuth();
  const [dados, setDados] = useState<AvaliacoesListaResponse | null>(null);
  const [nota, setNota] = useState<number>(5);
  const [hoverNota, setHoverNota] = useState<number>(0);
  const [comentario, setComentario] = useState('');
  const [loading, setLoading] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [solicitandoId, setSolicitandoId] = useState<number | null>(null);
  const [motivoExclusao, setMotivoExclusao] = useState('');
  const [enviandoSolicitacao, setEnviandoSolicitacao] = useState(false);
  const [confirmExcluirId, setConfirmExcluirId] = useState<number | null>(null);
  const [excluindoAvaliacao, setExcluindoAvaliacao] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const toast = useToast();
  useEffect(() => {
    if (sucesso) toast.success(sucesso);
  }, [sucesso, toast]);
  useEffect(() => {
    if (erro) toast.error(erro);
  }, [erro, toast]);

  const alvoTipo = alvo?.tipo ?? null;
  const alvoId = alvo?.id ?? null;

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const carregar = useCallback(
    async (silencioso = false) => {
      if (!alvoTipo || !alvoId) return;
      if (!silencioso) {
        setLoading(true);
      }
      setErro('');
      try {
        const res = await api.listarAvaliacoes(alvoTipo, alvoId);
        setDados(res);
        if (res.minhaAvaliacao) {
          setNota(res.minhaAvaliacao.nota);
          setComentario(res.minhaAvaliacao.comentario);
        } else {
          setNota(5);
          setComentario('');
        }
      } catch (err) {
        setErro(getErrorMessage(err));
      } finally {
        if (!silencioso) {
          setLoading(false);
        }
      }
    },
    [alvoTipo, alvoId]
  );

  useEffect(() => {
    if (!alvoTipo || !alvoId) {
      setDados(null);
      return;
    }

    setDados(null);
    setSucesso('');
    setErro('');
    setSolicitandoId(null);
    setMotivoExclusao('');
    carregar(false);

    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onCloseRef.current();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [alvoTipo, alvoId, carregar]);

  if (!alvo) return null;

  const ehProprioDono = Boolean(
    dados?.ehDonoAlvo ||
      (user?.id && alvo.donoUsuarioId && Number(user.id) === Number(alvo.donoUsuarioId))
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!alvo) return;
    setEnviando(true);
    setErro('');
    setSucesso('');
    try {
      const res = await api.enviarAvaliacao(alvo.tipo, alvo.id, {
        nota,
        comentario: comentario.trim()
      });
      setDados(res);
      setSucesso('Avaliação publicada com sucesso!');
      onResumoAtualizado?.(alvo.id, {
        alvoId: alvo.id,
        media: res.media,
        total: res.total
      });
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setEnviando(false);
    }
  }

  function handleExcluir(id: number) {
    setConfirmExcluirId(id);
  }

  async function confirmarExclusaoAvaliacao() {
    if (!alvo || !confirmExcluirId) return;
    setExcluindoAvaliacao(true);
    setErro('');
    setSucesso('');
    try {
      await api.excluirAvaliacao(confirmExcluirId);
      const res = await api.listarAvaliacoes(alvo.tipo, alvo.id);
      setDados(res);
      if (!res.minhaAvaliacao) {
        setNota(5);
        setComentario('');
      }
      setConfirmExcluirId(null);
      setSucesso('Avaliação removida.');
      onResumoAtualizado?.(alvo.id, {
        alvoId: alvo.id,
        media: res.media,
        total: res.total
      });
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setExcluindoAvaliacao(false);
    }
  }

  async function handleEnviarSolicitacaoExclusao(avaliacaoId: number) {
    const motivo = motivoExclusao.trim();
    if (!motivo) {
      setErro('Informe o motivo para a equipe de moderação analisar a exclusão.');
      return;
    }
    setEnviandoSolicitacao(true);
    setErro('');
    setSucesso('');
    try {
      await api.solicitarExclusaoAvaliacao(avaliacaoId, motivo);
      setSolicitandoId(null);
      setMotivoExclusao('');
      setSucesso('Solicitação enviada! O administrador analisará o pedido de exclusão.');
      await carregar(true);
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setEnviandoSolicitacao(false);
    }
  }

  const notaAtiva = hoverNota || nota;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Avaliações de ${alvo.titulo}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card reviews-modal-card">
        <div className="modal-header">
          <div>
            <span className="hero-eyebrow">
              {alvo.tipo === 'EMPREENDEDOR' ? 'Avaliações do Negócio' : 'Avaliações do Serviço'}
            </span>
            <h2>{alvo.titulo}</h2>
            {alvo.subtitulo && <p className="card-subtitle">{alvo.subtitulo}</p>}
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Fechar avaliações"
          >
            ✕
          </button>
        </div>

        <div className="reviews-summary-bar">
          <div className="reviews-score">
            <strong>{dados && dados.total > 0 ? dados.media.toFixed(1).replace('.', ',') : '—'}</strong>
            <span>/ 5,0</span>
          </div>
          <div>
            <div className="reviews-stars-static" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((i) => (
                <span
                  key={i}
                  className={
                    dados && dados.media >= i - 0.3 ? 'star-filled' : 'star-empty'
                  }
                >
                  ★
                </span>
              ))}
            </div>
            <span className="small-meta">
              {dados
                ? `${dados.total} ${dados.total === 1 ? 'avaliação da comunidade' : 'avaliações da comunidade'}`
                : 'Carregando...'}
            </span>
          </div>
        </div>

        {sucesso && <div className="alert alert-success">{sucesso}</div>}
        {erro && <div className="alert alert-error">{erro}</div>}

        {isAuthenticated && !ehProprioDono ? (
          <form className="review-form" onSubmit={handleSubmit}>
            <div className="review-form-top">
              <strong>
                {dados?.minhaAvaliacao ? 'Editar sua avaliação' : 'Deixe sua avaliação'}
              </strong>
              <div className="star-picker" role="radiogroup" aria-label="Escolha de 1 a 5 estrelas">
                {[1, 2, 3, 4, 5].map((estrela) => (
                  <button
                    key={estrela}
                    type="button"
                    className={estrela <= notaAtiva ? 'star-btn active' : 'star-btn'}
                    onMouseEnter={() => setHoverNota(estrela)}
                    onMouseLeave={() => setHoverNota(0)}
                    onClick={() => setNota(estrela)}
                    aria-label={`${estrela} ${estrela === 1 ? 'estrela' : 'estrelas'}`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>

            <textarea
              required
              rows={2}
              maxLength={600}
              placeholder="Conte como foi o atendimento, qualidade ou pontualidade..."
              value={comentario}
              onChange={(e) => setComentario(e.target.value)}
            />

            <div className="review-form-actions">
              <span className="small-meta">{comentario.length}/600</span>
              <button type="submit" className="btn btn-primary btn-sm" disabled={enviando}>
                {enviando
                  ? 'Salvando...'
                  : dados?.minhaAvaliacao
                    ? 'Atualizar avaliação'
                    : 'Publicar avaliação'}
              </button>
            </div>
          </form>
        ) : !isAuthenticated ? (
          <div className="review-login-hint">
            Faça login na sua conta para avaliar e comentar.
          </div>
        ) : (
          <div className="review-login-hint">
            Você é o responsável por este perfil. Caso identifique um comentário indevido, você
            pode solicitar a exclusão para aprovação da moderação.
          </div>
        )}

        <div className="reviews-list">
          {loading ? (
            <div className="chat-empty">Carregando comentários...</div>
          ) : !dados || dados.avaliacoes.length === 0 ? (
            <div className="chat-empty">
              Ainda não há comentários aqui. Seja o primeiro a avaliar!
            </div>
          ) : (
            dados.avaliacoes.map((item) => (
              <article key={item.id} className="review-item">
                <div className="review-item-header">
                  <div>
                    <strong>{item.autorNome}</strong>
                    <span className="review-item-stars" aria-label={`Nota ${item.nota} de 5`}>
                      {'★'.repeat(item.nota)}
                      {'☆'.repeat(5 - item.nota)}
                    </span>
                  </div>
                  <div className="review-item-right">
                    <span className="small-meta">{formatarData(item.atualizadoEm || item.criadoEm)}</span>
                    {item.podeExcluir && (
                      <button
                        type="button"
                        className="btn-link-danger"
                        onClick={() => handleExcluir(item.id)}
                      >
                        Excluir
                      </button>
                    )}
                    {!item.podeExcluir && item.exclusaoSolicitada && (
                      <span className="badge badge-pending">Exclusão em análise</span>
                    )}
                    {!item.podeExcluir && item.podeSolicitarExclusao && (
                      <button
                        type="button"
                        className="btn-link-danger"
                        onClick={() => {
                          setSolicitandoId(solicitandoId === item.id ? null : item.id);
                          setMotivoExclusao('');
                          setErro('');
                        }}
                      >
                        {solicitandoId === item.id ? 'Cancelar' : 'Solicitar exclusão'}
                      </button>
                    )}
                  </div>
                </div>
                <p className="review-item-text">{item.comentario}</p>

                {solicitandoId === item.id && (
                  <div className="review-request-box">
                    <textarea
                      rows={2}
                      maxLength={400}
                      placeholder="Explique ao administrador por que este comentário deve ser removido (ex: ofensivo, spam, cliente não atendido)..."
                      value={motivoExclusao}
                      onChange={(e) => setMotivoExclusao(e.target.value)}
                    />
                    <div className="review-form-actions">
                      <span className="small-meta">{motivoExclusao.length}/400</span>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={enviandoSolicitacao}
                        onClick={() => handleEnviarSolicitacaoExclusao(item.id)}
                      >
                        {enviandoSolicitacao ? 'Enviando...' : 'Enviar para aprovação do Admin'}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </div>
      <ConfirmModal
        open={Boolean(confirmExcluirId)}
        title="Confirmar exclusão de avaliação"
        message="Deseja realmente excluir esta avaliação?"
        detail="Esta ação removerá a nota e o comentário permanentemente."
        danger
        loading={excluindoAvaliacao}
        confirmLabel="Sim"
        cancelLabel="Não"
        onConfirm={confirmarExclusaoAvaliacao}
        onCancel={() => setConfirmExcluirId(null)}
      />
    </div>
  );
}
