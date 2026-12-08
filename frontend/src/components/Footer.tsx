import type { AppTab } from '../utils/routeHelpers';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  isAuthenticated: boolean;
  onNavigate: (tab: AppTab) => void;
  onOpenAuth: () => void;
  onOpenSuporte: () => void;
}

export function Footer({
  isAuthenticated,
  onNavigate,
  onOpenAuth,
  onOpenSuporte
}: FooterProps) {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-col-brand">
          <BrandLogo size={26} />
          <p className="footer-desc">
            O melhor do seu bairro, a um toque. Conectamos empreendedores locais verificados,
            produtos, serviços e capacitação gratuita em Niterói e região.
          </p>
        </div>

        <div className="footer-col">
          <strong>Navegação</strong>
          <button type="button" className="footer-link" onClick={() => onNavigate('mural')}>
            Mural de Empreendedores
          </button>
          <button type="button" className="footer-link" onClick={() => onNavigate('servicos')}>
            Catálogo de Serviços
          </button>
          <button type="button" className="footer-link" onClick={() => onNavigate('cursos')}>
            Cursos Gratuitos
          </button>
        </div>

        <div className="footer-col">
          <strong>Empreendedores & Ajuda</strong>
          <button
            type="button"
            className="footer-link"
            onClick={() => (isAuthenticated ? onNavigate('meus') : onOpenAuth())}
          >
            {isAuthenticated ? 'Meus Negócios' : 'Cadastrar meu negócio'}
          </button>
          <button type="button" className="footer-link" onClick={onOpenSuporte}>
            Central de Ajuda e Suporte
          </button>
          <span className="footer-meta-text">Perfis verificados por moderação</span>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} Vizin. Todos os direitos reservados.</span>
        <span>Feito para fortalecer a economia local • Niterói, RJ</span>
      </div>
    </footer>
  );
}
