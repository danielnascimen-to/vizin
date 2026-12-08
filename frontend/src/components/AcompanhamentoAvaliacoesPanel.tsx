import type {
  AvaliacaoResumo,
  Empreendedor,
  Servico,
  TipoAvaliacao
} from '../types/api';
import { RatingPill } from './AvaliacoesModal';

export interface AvaliacaoAlvoPainel {
  tipo: TipoAvaliacao;
  id: number;
  titulo: string;
  subtitulo?: string;
  donoUsuarioId?: number | null;
}

interface AcompanhamentoAvaliacoesPanelProps {
  negociosAprovados: Empreendedor[];
  resumosEmp: Record<number, AvaliacaoResumo>;
  resumosSrv: Record<number, AvaliacaoResumo>;
  meusServicos: Servico[];
  loading: boolean;
  totalAvaliacoesRecebidas: number;
  onSelecionarAlvo: (alvo: AvaliacaoAlvoPainel) => void;
}

export function AcompanhamentoAvaliacoesPanel({
  negociosAprovados,
  resumosEmp,
  resumosSrv,
  meusServicos,
  loading,
  totalAvaliacoesRecebidas,
  onSelecionarAlvo
}: AcompanhamentoAvaliacoesPanelProps) {
  if (negociosAprovados.length === 0) return null;

  return (
    <div className="panel reviews-tracking-panel">
      <div className="reviews-panel-header">
        <div className="reviews-panel-copy">
          <h2>Acompanhamento de Avaliações</h2>
          <p className="card-subtitle">
            Visualize notas e comentários recebidos nos seus negócios e serviços, ou solicite revisão à moderação.
          </p>
        </div>
        <span className="badge badge-ramo reviews-total-pill">
          {totalAvaliacoesRecebidas}{' '}
          {totalAvaliacoesRecebidas === 1 ? 'avaliação recebida' : 'avaliações recebidas'}
        </span>
      </div>

      {loading ? (
        <div className="state-box">Carregando resumo das avaliações...</div>
      ) : (
        <div className="stack-list">
          {negociosAprovados.map((emp) => {
            const resumo = resumosEmp[emp.id];
            const servicosDoNegocio = meusServicos.filter(
              (s) => s.empreendedorId === emp.id
            );

            const alvoEmp: AvaliacaoAlvoPainel = {
              tipo: 'EMPREENDEDOR',
              id: emp.id,
              titulo: emp.nomeNegocio,
              subtitulo: `${emp.ramoAtuacao} • ${emp.localizacao}`,
              donoUsuarioId: emp.usuarioId
            };

            return (
              <article key={`rev-emp-${emp.id}`} className="list-card review-track-card">
                <div className="review-track-row">
                  <div className="review-track-info">
                    <strong>{emp.nomeNegocio}</strong>
                    <span className="small-meta">Negócio • {emp.ramoAtuacao}</span>
                  </div>
                  <div className="review-track-actions">
                    <RatingPill
                      resumo={resumo}
                      onClick={() => onSelecionarAlvo(alvoEmp)}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onSelecionarAlvo(alvoEmp)}
                    >
                      Ver comentários
                    </button>
                  </div>
                </div>

                {servicosDoNegocio.length > 0 && (
                  <div className="servicos-mini-list" style={{ marginTop: '0.75rem' }}>
                    {servicosDoNegocio.map((srv) => {
                      const alvoSrv: AvaliacaoAlvoPainel = {
                        tipo: 'SERVICO',
                        id: srv.id,
                        titulo: srv.titulo,
                        subtitulo: `${srv.nomeNegocio} • ${srv.categoria}`,
                        donoUsuarioId: emp.usuarioId
                      };

                      return (
                        <div key={`rev-srv-${srv.id}`} className="servico-mini-item review-track-row">
                          <div className="review-track-info">
                            <strong>{srv.titulo}</strong>
                            <span className="small-meta">Serviço • {srv.categoria}</span>
                          </div>
                          <div className="review-track-actions">
                            <RatingPill
                              resumo={resumosSrv[srv.id]}
                              onClick={() => onSelecionarAlvo(alvoSrv)}
                            />
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => onSelecionarAlvo(alvoSrv)}
                            >
                              Comentários
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
