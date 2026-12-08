import { useState } from 'react';
import type {
  AvaliacaoResumo,
  Empreendedor,
  SolicitacaoExclusaoNegocio,
  StatusModeracao
} from '../types/api';
import {
  buildInstagramLink,
  formatTipoAtendimento,
  sanitizeExternalUrl
} from '../utils/contactHelpers';
import { sanitizeImageUrl } from '../utils/imageHelpers';
import { RatingPill } from './AvaliacoesModal';
import { ChatModeracao } from './ChatModeracao';
import { GerenciarServicosNegocio } from './GerenciarServicosNegocio';

function statusBadgeClass(status: StatusModeracao): string {
  if (status === 'APROVADO') return 'badge badge-approved';
  if (status === 'REJEITADO') return 'badge badge-rejected';
  return 'badge badge-pending';
}

interface NegocioCardProps {
  emp: Empreendedor;
  resumo?: AvaliacaoResumo;
  exclusoes: SolicitacaoExclusaoNegocio[];
  naoLidas: number;
  emEdicao: boolean;
  servicosAberto: boolean;
  chatAberto: boolean;
  onEditar: (emp: Empreendedor) => void;
  onAbrirChat: (empreendedorId: number) => void;
  onAbrirServicos: (empreendedorId: number) => void;
  onAbrirAvaliacoes: (emp: Empreendedor) => void;
  onSolicitarExclusao: (emp: Empreendedor, motivo: string) => void;
  onExcluirDireto: (emp: Empreendedor) => void;
  onMensagensLidas?: (empreendedorId: number, ultimaMensagemId: number) => void;
  onErro: (mensagem: string) => void;
}

export function NegocioCard({
  emp,
  resumo,
  exclusoes,
  naoLidas,
  emEdicao,
  servicosAberto,
  chatAberto,
  onEditar,
  onAbrirChat,
  onAbrirServicos,
  onAbrirAvaliacoes,
  onSolicitarExclusao,
  onExcluirDireto,
  onMensagensLidas,
  onErro
}: NegocioCardProps) {
  const [solicitandoExclusao, setSolicitandoExclusao] = useState(false);
  const [motivoExclusao, setMotivoExclusao] = useState('');

  const insta = buildInstagramLink(emp.instagram);
  const siteUrl = sanitizeExternalUrl(emp.sitePortfolio);
  const imgUrl = sanitizeImageUrl(emp.imagemUrl);
  const temExclusaoPendente = exclusoes.some((s) => s.status === 'PENDENTE');
  const temNaoLidas = naoLidas > 0;

  return (
    <article className={emEdicao ? 'list-card list-card-editing' : 'list-card'}>
      <div className="list-card-media-row">
        {imgUrl && (
          <img
            src={imgUrl}
            alt={`Foto de ${emp.nomeNegocio}`}
            className="list-card-thumb"
          />
        )}
        <div className="list-card-body">
          <div className="card-top">
            <strong>{emp.nomeNegocio}</strong>
            <span className={statusBadgeClass(emp.status)}>{emp.status}</span>
          </div>
          <p className="card-subtitle">
            {emp.ramoAtuacao} • {formatTipoAtendimento(emp.tipoAtendimento)} •{' '}
            {emp.localizacao}
          </p>
          <p className="small-meta">
            {emp.telefone} • {emp.email}
          </p>
        </div>
      </div>

      {(insta || siteUrl) && (
        <div className="social-links social-links-compact">
          {insta && (
            <a
              href={insta.url}
              target="_blank"
              rel="noopener noreferrer"
              className="link-pill"
            >
              {insta.handle}
            </a>
          )}
          {siteUrl && (
            <a
              href={siteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="link-pill"
            >
              Portfólio / Site ↗
            </a>
          )}
        </div>
      )}

      {emp.status === 'REJEITADO' && emp.motivoRejeicao && (
        <div className="rejection-box">
          <strong>Motivo da rejeição:</strong> {emp.motivoRejeicao}
        </div>
      )}

      <div className="list-card-actions">
        <button
          type="button"
          className={
            emp.status === 'REJEITADO'
              ? 'btn btn-primary btn-sm'
              : 'btn btn-secondary btn-sm'
          }
          onClick={() => onEditar(emp)}
        >
          {emp.status === 'REJEITADO' ? 'Corrigir e reenviar' : 'Editar cadastro'}
        </button>

        {emp.status === 'APROVADO' && (
          <>
            <button
              type="button"
              className={
                servicosAberto ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'
              }
              onClick={() => onAbrirServicos(emp.id)}
            >
              {servicosAberto ? 'Fechar produtos/serviços' : 'Produtos / Serviços'}
            </button>
            <RatingPill resumo={resumo} onClick={() => onAbrirAvaliacoes(emp)} />
          </>
        )}

        <button
          type="button"
          className={temNaoLidas ? 'btn btn-notif btn-sm' : 'btn btn-ghost btn-sm'}
          onClick={() => onAbrirChat(emp.id)}
        >
          {chatAberto ? 'Fechar mensagens' : 'Mensagens com admin'}
          {temNaoLidas && <span className="notif-badge">Nova</span>}
        </button>

        {emp.status !== 'APROVADO' ? (
          <button
            type="button"
            className="btn-link-danger"
            onClick={() => {
              onErro('');
              onExcluirDireto(emp);
            }}
          >
            Excluir
          </button>
        ) : temExclusaoPendente ? (
          <span className="badge badge-pending">Exclusão em análise</span>
        ) : (
          <button
            type="button"
            className="btn-link-danger"
            onClick={() => {
              setSolicitandoExclusao((prev) => !prev);
              setMotivoExclusao('');
              onErro('');
            }}
          >
            {solicitandoExclusao ? 'Cancelar' : 'Solicitar exclusão'}
          </button>
        )}
      </div>

      {emp.status === 'APROVADO' && !temExclusaoPendente && solicitandoExclusao && (
        <div className="review-request-box">
          <textarea
            rows={2}
            maxLength={400}
            placeholder="Explique ao administrador por que deseja excluir este negócio..."
            value={motivoExclusao}
            onChange={(e) => setMotivoExclusao(e.target.value)}
          />
          <div className="review-form-actions">
            <span className="small-meta">{motivoExclusao.length}/400</span>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                if (!motivoExclusao.trim()) {
                  onErro('Informe o motivo antes de enviar a solicitação de exclusão.');
                  return;
                }
                onSolicitarExclusao(emp, motivoExclusao.trim());
              }}
            >
              Enviar para aprovação do Admin
            </button>
          </div>
        </div>
      )}

      {servicosAberto && emp.status === 'APROVADO' && (
        <GerenciarServicosNegocio
          empreendedorId={emp.id}
          nomeNegocio={emp.nomeNegocio}
        />
      )}

      {chatAberto && (
        <ChatModeracao
          empreendedorId={emp.id}
          onMensagensLidas={onMensagensLidas}
          placeholder="Tire dúvidas ou envie esclarecimentos para a moderação..."
        />
      )}
    </article>
  );
}
