import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { api, getErrorMessage } from '../services/api';

interface FaqItem {
  id: string;
  pergunta: string;
  resposta: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'cadastro',
    pergunta: 'Como cadastrar meu negócio?',
    resposta:
      'Clique em "Entrar / Cadastrar" no topo, crie sua conta e acesse a aba "Meus Negócios". Preencha os dados do empreendimento e envie para aprovação da moderação.'
  },
  {
    id: 'moderacao',
    pergunta: 'Como funciona a aprovação?',
    resposta:
      'Todos os negócios passam por conferência da equipe Vizin para manter o diretório seguro. Assim que for aprovado ou precisar de ajuste, você recebe um alerta no sino de notificações.'
  },
  {
    id: 'fotos',
    pergunta: 'Como colocar fotos dos produtos?',
    resposta:
      'Depois que o negócio estiver APROVADO, abra "Meus Negócios", clique em "Produtos / Serviços" e envie fotos PNG, JPG ou WebP direto do celular ou computador.'
  },
  {
    id: 'contato',
    pergunta: 'Como falo com um empreendedor?',
    resposta:
      'Nos cards do Mural e de Serviços você encontra o botão do WhatsApp, além de Instagram, site e e-mail comercial para combinar direto com quem presta o serviço.'
  },
  {
    id: 'denuncia',
    pergunta: 'Como denunciar um anúncio irregular?',
    resposta:
      'Na aba "Serviços", clique no ícone da bandeira ao lado do botão do WhatsApp no card do anúncio, selecione o motivo e envie para nossa equipe analisar.'
  }
];

const ASSUNTOS_SUPORTE = [
  'Dúvida sobre cadastro',
  'Aprovação / Moderação',
  'Problema técnico no site',
  'Sugestão de melhoria',
  'Denúncia ou segurança',
  'Outro assunto'
];

interface SuporteWidgetProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}

export function SuporteWidget({ open, onToggle, onClose }: SuporteWidgetProps) {
  const { user } = useAuth();
  const toast = useToast();
  const [aba, setAba] = useState<'faq' | 'contato'>('faq');
  const [historico, setHistorico] = useState<Array<{ autor: 'bot' | 'user'; texto: string }>>([
    {
      autor: 'bot',
      texto:
        'Olá! Sou o assistente da Vizin. Escolha uma dúvida rápida abaixo ou fale direto com a nossa equipe.'
    }
  ]);

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [assunto, setAssunto] = useState(ASSUNTOS_SUPORTE[0]);
  const [mensagem, setMensagem] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  useEffect(() => {
    if (user) {
      setNome((prev) => prev || user.nome || '');
      setEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  function selecionarFaq(item: FaqItem) {
    setHistorico((prev) => [
      ...prev,
      { autor: 'user', texto: item.pergunta },
      { autor: 'bot', texto: item.resposta }
    ]);
  }

  async function handleEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnviando(true);
    setErro('');
    setSucesso('');
    try {
      await api.enviarSuporte({
        nome: nome.trim(),
        email: email.trim(),
        assunto,
        mensagem: mensagem.trim()
      });
      const okMsg = 'Mensagem enviada! Nossa equipe recebeu seu contato e responderá por e-mail.';
      setSucesso(okMsg);
      toast.success(okMsg);
      setMensagem('');
    } catch (err) {
      const errMsg = getErrorMessage(err);
      setErro(errMsg);
      toast.error(errMsg);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      {open && (
        <aside className="support-drawer" role="dialog" aria-label="Central de ajuda e suporte Vizin">
          <div className="support-header">
            <div>
              <strong>Suporte Vizin</strong>
              <span className="support-sub">Dúvidas rápidas ou contato direto</span>
            </div>
            <button
              type="button"
              className="support-close"
              onClick={onClose}
              aria-label="Fechar suporte"
            >
              ✕
            </button>
          </div>

          <div className="support-tabs">
            <button
              type="button"
              className={aba === 'faq' ? 'support-tab active' : 'support-tab'}
              onClick={() => setAba('faq')}
            >
              Dúvidas rápidas
            </button>
            <button
              type="button"
              className={aba === 'contato' ? 'support-tab active' : 'support-tab'}
              onClick={() => setAba('contato')}
            >
              Falar com o Admin
            </button>
          </div>

          {aba === 'faq' ? (
            <div className="support-body">
              <div className="support-chat-log">
                {historico.map((msg, idx) => (
                  <div
                    key={idx}
                    className={
                      msg.autor === 'bot'
                        ? 'support-bubble support-bubble-bot'
                        : 'support-bubble support-bubble-user'
                    }
                  >
                    {msg.texto}
                  </div>
                ))}
              </div>

              <div className="support-quick-list">
                {FAQ_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="support-quick-btn"
                    onClick={() => selecionarFaq(item)}
                  >
                    {item.pergunta}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-sm btn-full"
                onClick={() => setAba('contato')}
              >
                Não encontrou? Enviar mensagem ao suporte
              </button>
            </div>
          ) : (
            <form className="support-body form-stack" onSubmit={handleEnviar}>
              {sucesso && <div className="alert alert-success">{sucesso}</div>}
              {erro && <div className="alert alert-error">{erro}</div>}

              <label>
                Seu nome
                <input
                  required
                  maxLength={120}
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Como podemos te chamar?"
                />
              </label>

              <label>
                E-mail para resposta
                <input
                  type="email"
                  required
                  maxLength={120}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                />
              </label>

              <label>
                Assunto
                <select value={assunto} onChange={(e) => setAssunto(e.target.value)}>
                  {ASSUNTOS_SUPORTE.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Mensagem
                <textarea
                  required
                  rows={3}
                  maxLength={1500}
                  value={mensagem}
                  onChange={(e) => setMensagem(e.target.value)}
                  placeholder="Conte como podemos ajudar..."
                />
              </label>

              <button type="submit" className="btn btn-primary btn-full" disabled={enviando}>
                {enviando ? 'Enviando...' : 'Enviar para o suporte'}
              </button>
            </form>
          )}
        </aside>
      )}

      <button
        type="button"
        className="support-fab"
        onClick={onToggle}
        aria-label={open ? 'Fechar suporte' : 'Abrir ajuda e suporte'}
        title="Ajuda e Suporte"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
        <span className="support-fab-label">Suporte</span>
      </button>
    </>
  );
}
