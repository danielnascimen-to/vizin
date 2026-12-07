import { useToast } from '../context/useToast';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/useAuth';
import { PasswordInput } from './PasswordInput';
import { api, ApiError, getErrorMessage } from '../services/api';
import type { PerfilUsuario, SolicitacaoAlteracaoEmail } from '../types/api';

function formatarDataHora(iso?: string | null): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function statusEmailBadgeClass(status: string): string {
  if (status === 'APROVADA') return 'badge badge-approved';
  if (status === 'REJEITADA') return 'badge badge-rejected';
  return 'badge badge-pending';
}

export function MeuPerfil() {
  const { refreshUser, isAdminPrincipal } = useAuth();
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
  const [historicoEmail, setHistoricoEmail] = useState<SolicitacaoAlteracaoEmail[]>([]);
  const [loading, setLoading] = useState(true);

  const [nome, setNome] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [salvandoPerfil, setSalvandoPerfil] = useState(false);
  const [erroPerfil, setErroPerfil] = useState('');
  const [camposErro, setCamposErro] = useState<Record<string, string> | null>(null);
  const [sucessoPerfil, setSucessoPerfil] = useState('');

  const [novoEmail, setNovoEmail] = useState('');
  const [motivoEmail, setMotivoEmail] = useState('');
  const [enviandoEmail, setEnviandoEmail] = useState(false);
  const [erroEmail, setErroEmail] = useState('');
  const [sucessoEmail, setSucessoEmail] = useState('');
  const toast = useToast();
  useEffect(() => {
    if (sucessoPerfil) toast.success(sucessoPerfil);
  }, [sucessoPerfil, toast]);
  useEffect(() => {
    if (erroPerfil) toast.error(erroPerfil);
  }, [erroPerfil, toast]);
  useEffect(() => {
    if (sucessoEmail) toast.success(sucessoEmail);
  }, [sucessoEmail, toast]);
  useEffect(() => {
    if (erroEmail) toast.error(erroEmail);
  }, [erroEmail, toast]);

  const carregar = useCallback(async () => {
    setLoading(true);
    setErroPerfil('');
    try {
      const [dadosPerfil, historico] = await Promise.all([
        api.obterMeuPerfil(),
        api.listarMinhasAlteracoesEmail()
      ]);
      setPerfil(dadosPerfil);
      setNome(dadosPerfil.nome || '');
      setDataNascimento(dadosPerfil.dataNascimento || '');
      setHistoricoEmail(Array.isArray(historico) ? historico : []);
    } catch (err) {
      setErroPerfil(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function handleSalvarPerfil(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErroPerfil('');
    setCamposErro(null);
    setSucessoPerfil('');

    if (novaSenha && novaSenha !== confirmarSenha) {
      setErroPerfil('A confirmação da nova senha não confere.');
      return;
    }

    setSalvandoPerfil(true);
    try {
      const atualizado = await api.atualizarMeuPerfil({
        nome: nome.trim(),
        dataNascimento,
        senhaAtual: novaSenha ? senhaAtual : undefined,
        novaSenha: novaSenha || undefined
      });
      setPerfil(atualizado);
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmarSenha('');
      setSucessoPerfil('Informações da conta atualizadas com sucesso!');
      await refreshUser();
    } catch (err) {
      setErroPerfil(getErrorMessage(err));
      setCamposErro(err instanceof ApiError ? err.campos : null);
    } finally {
      setSalvandoPerfil(false);
    }
  }

  async function handleSolicitarTrocaEmail(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErroEmail('');
    setSucessoEmail('');

    setEnviandoEmail(true);
    try {
      await api.solicitarAlteracaoEmail({
        novoEmail: novoEmail.trim(),
        motivo: motivoEmail.trim() || undefined
      });
      setNovoEmail('');
      setMotivoEmail('');
      setSucessoEmail(
        'Solicitação enviada! O administrador analisará o pedido de alteração de e-mail e você será notificado.'
      );
      await carregar();
    } catch (err) {
      setErroEmail(getErrorMessage(err));
    } finally {
      setEnviandoEmail(false);
    }
  }

  if (loading) {
    return (
      <section className="section">
        <div className="state-box">Carregando seu perfil...</div>
      </section>
    );
  }

  const temPendente = Boolean(perfil?.solicitacaoEmailPendente);

  return (
    <section className="section">
      <div className="section-header">
        <div>
          <h1>Meu Perfil</h1>
          <p>
            Atualize seus dados cadastrais e senha. Por segurança, a alteração do e-mail de acesso
            requer aprovação da administração.
          </p>
        </div>
      </div>

      <div className="two-col-layout">
        <div className="panel">
          <h2>Dados da conta</h2>
          {sucessoPerfil && <div className="alert alert-success">{sucessoPerfil}</div>}
          {erroPerfil && (
            <div className="alert alert-error">
              <div>{erroPerfil}</div>
              {camposErro && (
                <ul className="field-errors">
                  {Object.entries(camposErro).map(([k, v]) => (
                    <li key={k}>
                      <strong>{k}:</strong> {v}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <form className="form-stack" onSubmit={handleSalvarPerfil}>
            <label>
              Nome completo
              <input
                required
                minLength={2}
                maxLength={120}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
            </label>

            <label>
              E-mail de acesso (protegido)
              <input type="email" value={perfil?.email || ''} disabled readOnly />
              <span className="field-hint">
                Para alterar seu e-mail de login, envie uma solicitação ao lado para aprovação da administração.
              </span>
            </label>

            <label>
              Data de nascimento (18+)
              <input
                type="date"
                required
                value={dataNascimento}
                onChange={(e) => setDataNascimento(e.target.value)}
              />
            </label>

            <div className="profile-password-section">
              <strong>Alterar senha (opcional)</strong>
              <span className="field-hint">
                Deixe em branco caso não queira trocar sua senha atual.
              </span>
            </div>

            <label>
              Senha atual
              <PasswordInput
                autoComplete="current-password"
                value={senhaAtual}
                onChange={(e) => setSenhaAtual(e.target.value)}
                placeholder="Informe sua senha atual"
              />
            </label>

            <label>
              Nova senha
              <PasswordInput
                autoComplete="new-password"
                minLength={8}
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                placeholder="Mín. 8 chars (maiúsc., minúsc., número e símbolo)"
              />
            </label>

            <label>
              Confirmar nova senha
              <PasswordInput
                autoComplete="new-password"
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                placeholder="Repita a nova senha"
              />
            </label>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={salvandoPerfil}
            >
              {salvandoPerfil ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </form>
        </div>

        <div className="panel">
          <h2>Alteração de e-mail (aprovação Admin)</h2>
          <p className="card-subtitle" style={{ marginBottom: '0.85rem' }}>
            Solicite a mudança do seu e-mail de acesso. Após a aprovação, utilize o novo e-mail no
            próximo login.
          </p>

          {sucessoEmail && <div className="alert alert-success">{sucessoEmail}</div>}
          {erroEmail && <div className="alert alert-error">{erroEmail}</div>}

          {isAdminPrincipal ? (
            <div className="alert alert-warning">
              O e-mail da conta de <strong>Administrador Principal</strong> é protegido contra
              alteração por segurança da governança.
            </div>
          ) : temPendente && perfil?.solicitacaoEmailPendente ? (
            <div className="alert alert-warning">
              <strong>Solicitação em análise:</strong> troca de{' '}
              <code>{perfil.solicitacaoEmailPendente.emailAtual}</code> para{' '}
              <code>{perfil.solicitacaoEmailPendente.novoEmail}</code> enviada em{' '}
              {formatarDataHora(perfil.solicitacaoEmailPendente.criadoEm)}.
            </div>
          ) : (
            <form className="form-stack" onSubmit={handleSolicitarTrocaEmail}>
              <label>
                Novo e-mail desejado
                <input
                  type="email"
                  required
                  maxLength={120}
                  value={novoEmail}
                  onChange={(e) => setNovoEmail(e.target.value)}
                  placeholder="novo.email@exemplo.com"
                />
              </label>

              <label>
                Motivo da alteração (opcional)
                <textarea
                  rows={2}
                  maxLength={400}
                  value={motivoEmail}
                  onChange={(e) => setMotivoEmail(e.target.value)}
                  placeholder="Ex: troca para e-mail profissional ou perda de acesso ao antigo..."
                />
              </label>

              <button
                type="submit"
                className="btn btn-secondary btn-full"
                disabled={enviandoEmail}
              >
                {enviandoEmail ? 'Enviando solicitação...' : 'Solicitar alteração de e-mail'}
              </button>
            </form>
          )}

          {historicoEmail.length > 0 && (
            <div style={{ marginTop: '1.25rem' }}>
              <strong style={{ display: 'block', marginBottom: '0.5rem' }}>
                Histórico de solicitações
              </strong>
              <div className="stack-list">
                {historicoEmail.map((item) => (
                  <article key={item.id} className="list-card">
                    <div className="card-top">
                      <span className="small-meta">{formatarDataHora(item.criadoEm)}</span>
                      <span className={statusEmailBadgeClass(item.status)}>{item.status}</span>
                    </div>
                    <p className="card-subtitle" style={{ wordBreak: 'break-word' }}>
                      {item.emailAtual} → <strong>{item.novoEmail}</strong>
                    </p>
                    {item.motivo && <p className="small-meta">Motivo: {item.motivo}</p>}
                    {item.respostaAdmin && (
                      <p className="small-meta">
                        <strong>Resposta da administração:</strong> {item.respostaAdmin}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
