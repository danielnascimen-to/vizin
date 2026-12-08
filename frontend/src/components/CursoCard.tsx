import { useEffect, useState } from 'react';
import type { Curso } from '../types/api';

interface CursoCardProps {
  curso: Curso;
  isAdmin: boolean;
  isAdminPrincipal: boolean;
  exclusaoResetKey: number;
  onEditar: (curso: Curso) => void;
  onExcluirDireto: (curso: Curso) => void;
  onSolicitarExclusao: (curso: Curso, motivo?: string) => void;
}

export function CursoCard({
  curso,
  isAdmin,
  isAdminPrincipal,
  exclusaoResetKey,
  onEditar,
  onExcluirDireto,
  onSolicitarExclusao
}: CursoCardProps) {
  const [solicitandoExclusao, setSolicitandoExclusao] = useState(false);
  const [motivoExclusao, setMotivoExclusao] = useState('');

  useEffect(() => {
    setSolicitandoExclusao(false);
    setMotivoExclusao('');
  }, [exclusaoResetKey]);

  return (
    <article className="card">
      <div className="card-top">
        <span className="badge badge-ramo">{curso.categoria}</span>
        <span className="badge badge-neutral">{curso.cargaHoraria}h</span>
      </div>
      <h2 className="card-title">{curso.titulo}</h2>
      <p className="card-subtitle">Instrutor: {curso.instrutor}</p>
      <p className="card-desc">{curso.descricao}</p>

      {!isAdminPrincipal && solicitandoExclusao && (
        <div className="review-request-box" style={{ marginBottom: '0.75rem' }}>
          <textarea
            rows={2}
            maxLength={400}
            placeholder="Motivo da exclusão para o Admin Master (opcional)..."
            value={motivoExclusao}
            onChange={(e) => setMotivoExclusao(e.target.value)}
          />
          <div className="review-form-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setSolicitandoExclusao(false);
                setMotivoExclusao('');
              }}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onSolicitarExclusao(curso, motivoExclusao.trim() || undefined)}
            >
              Enviar pedido
            </button>
          </div>
        </div>
      )}

      <div className="card-footer card-footer-compact">
        <a
          className="btn btn-secondary"
          href={curso.linkAcesso}
          target="_blank"
          rel="noopener noreferrer"
        >
          Acessar curso
        </a>
        {isAdminPrincipal && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onEditar(curso)}
          >
            Editar
          </button>
        )}
        {isAdmin && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => {
              if (isAdminPrincipal) {
                onExcluirDireto(curso);
              } else {
                setSolicitandoExclusao((prev) => !prev);
                setMotivoExclusao('');
              }
            }}
          >
            {isAdminPrincipal ? 'Excluir' : 'Solicitar exclusão'}
          </button>
        )}
      </div>
    </article>
  );
}
