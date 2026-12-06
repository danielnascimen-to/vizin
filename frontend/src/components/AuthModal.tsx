import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { ApiError, getErrorMessage } from '../services/api';
import { PasswordInput } from './PasswordInput';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const { login, register } = useAuth();
  const toast = useToast();
  const [modo, setModo] = useState<'login' | 'register'>('login');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [erro, setErro] = useState('');
  const [camposErro, setCamposErro] = useState<Record<string, string> | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro('');
    setCamposErro(null);
    setSubmitting(true);

    try {
      if (modo === 'login') {
        const logged = await login(email, senha);
        const primeiroNome = String(logged?.nome || '').trim().split(/\s+/)[0];
        toast.success(
          primeiroNome ? `Bem-vindo(a) de volta, ${primeiroNome}!` : 'Login realizado com sucesso!'
        );
      } else {
        const created = await register({ nome, email, senha, dataNascimento });
        const primeiroNome = String(created?.nome || nome).trim().split(/\s+/)[0];
        toast.success(
          primeiroNome
            ? `Conta criada com sucesso! Bem-vindo(a) à Vizin, ${primeiroNome}!`
            : 'Conta criada com sucesso!'
        );
      }
      setSenha('');
      onClose();
    } catch (err) {
      const msg = getErrorMessage(err);
      setErro(msg);
      setCamposErro(err instanceof ApiError ? err.campos : null);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{modo === 'login' ? 'Entrar na plataforma' : 'Criar conta'}</h2>
          <button type="button" className="icon-close" onClick={onClose} aria-label="Fechar">
            ✕
          </button>
        </div>

        <div className="mode-switch">
          <button
            type="button"
            className={modo === 'login' ? 'active' : ''}
            onClick={() => {
              setModo('login');
              setErro('');
              setCamposErro(null);
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={modo === 'register' ? 'active' : ''}
            onClick={() => {
              setModo('register');
              setErro('');
              setCamposErro(null);
            }}
          >
            Cadastrar
          </button>
        </div>

        {erro && (
          <div className="alert alert-error">
            <div>{erro}</div>
            {camposErro && (
              <ul className="field-errors">
                {Object.entries(camposErro).map(([campo, msg]) => (
                  <li key={campo}>
                    <strong>{campo}:</strong> {msg}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit}>
          {modo === 'register' && (
            <label>
              Nome completo
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Maria da Silva"
              />
            </label>
          )}

          <label>
            E-mail
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
            />
          </label>

          <label>
            Senha
            <PasswordInput
              required
              autoComplete={modo === 'login' ? 'current-password' : 'new-password'}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder={modo === 'register' ? 'Mínimo 8 caracteres fortes' : 'Sua senha'}
            />
          </label>

          {modo === 'register' && (
            <label>
              Data de nascimento (18+) (obrigatório ter 18+ anos)
              <input
                type="date"
                required
                value={dataNascimento}
                onChange={(e) => setDataNascimento(e.target.value)}
              />
            </label>
          )}

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting
              ? 'Processando...'
              : modo === 'login'
                ? 'Entrar'
                : 'Criar minha conta'}
          </button>
        </form>
      </div>
    </div>
  );
}
