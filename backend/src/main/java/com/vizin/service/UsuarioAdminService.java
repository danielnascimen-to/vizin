package com.vizin.service;

import com.vizin.dto.AlterarRoleUsuarioRequest;
import com.vizin.dto.PaginaResponse;
import com.vizin.dto.UsuarioAdminResponse;
import com.vizin.exception.AcessoNegadoException;
import com.vizin.exception.ConflitoException;
import com.vizin.exception.CredenciaisInvalidasException;
import com.vizin.exception.RecursoNaoEncontradoException;
import com.vizin.model.Role;
import com.vizin.model.Usuario;
import com.vizin.repository.RefreshTokenRepository;
import com.vizin.repository.UsuarioRepository;
import com.vizin.security.ContextoAutenticacao;
import com.vizin.security.UsuarioPrincipal;
import com.vizin.util.PageUtils;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Service
public class UsuarioAdminService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("id", "nome", "email", "role", "ativo");
    private static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "id");

    private final UsuarioRepository usuarioRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final ContextoAutenticacao contextoAutenticacao;

    @PersistenceContext
    private EntityManager entityManager;

    @Value("${app.admin.email:}")
    private String adminPrincipalEmail;

    public UsuarioAdminService(
            UsuarioRepository usuarioRepository,
            RefreshTokenRepository refreshTokenRepository,
            ContextoAutenticacao contextoAutenticacao
    ) {
        this.usuarioRepository = usuarioRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.contextoAutenticacao = contextoAutenticacao;
    }

    @Transactional(readOnly = true)
    public PaginaResponse<UsuarioAdminResponse> listarParaAdmin(
            Role role,
            String busca,
            Pageable pageable
    ) {
        Pageable safePageable = PageUtils.sanitize(pageable, ALLOWED_SORT_FIELDS, DEFAULT_SORT);
        Page<UsuarioAdminResponse> page = usuarioRepository
                .buscarParaAdmin(role, normalizarFiltro(busca), safePageable)
                .map(u -> UsuarioAdminResponse.fromEntity(u, isAdminPrincipal(u)));

        return PaginaResponse.fromPage(page);
    }

    @Transactional
    public UsuarioAdminResponse alterarRole(Long id, AlterarRoleUsuarioRequest request) {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));

        Usuario solicitante = usuarioRepository.findById(principal.getId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário autenticado não encontrado."));

        if (!isAdminPrincipal(solicitante)) {
            throw new AcessoNegadoException(
                    "Apenas o administrador principal pode promover ou rebaixar administradores."
            );
        }

        if (principal.getId().equals(id)) {
            throw new ConflitoException("Você não pode alterar o próprio perfil de administrador.");
        }

        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado."));

        if (usuario.getRole() == request.role()) {
            return UsuarioAdminResponse.fromEntity(usuario, isAdminPrincipal(usuario));
        }

        if (usuario.getRole() == Role.ROLE_ADMIN && request.role() != Role.ROLE_ADMIN) {
            if (isAdminPrincipal(usuario)) {
                throw new AcessoNegadoException(
                        "O administrador principal configurado no servidor não pode ser rebaixado."
                );
            }
            long totalAdminsAtivos = usuarioRepository.countByRoleAndAtivoTrue(Role.ROLE_ADMIN);
            if (totalAdminsAtivos <= 1) {
                throw new ConflitoException("Não é possível remover o último administrador ativo do sistema.");
            }
        }

        if (request.role() == Role.ROLE_ADMIN) {
            String emailAlvo = usuario.getEmail() == null ? "" : usuario.getEmail().trim().toLowerCase();
            if (!emailAlvo.endsWith("@vizin.org")) {
                throw new AcessoNegadoException(
                        "Esta conta não é elegível para promoção a administrador."
                );
            }
        }

        usuario.setRole(request.role());
        usuario.incrementarTokenVersion();
        Usuario salvo = usuarioRepository.save(usuario);
        refreshTokenRepository.revogarTodosPorUsuarioId(salvo.getId());
        return UsuarioAdminResponse.fromEntity(salvo, isAdminPrincipal(salvo));
    }

    @Transactional
    public void excluirUsuarioDireto(Long id) {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));

        Usuario solicitante = usuarioRepository.findById(principal.getId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário autenticado não encontrado."));

        if (!isAdminPrincipal(solicitante)) {
            throw new AcessoNegadoException(
                    "Apenas o administrador principal pode excluir usuários diretamente. Envie uma solicitação de aprovação."
            );
        }

        if (principal.getId().equals(id)) {
            throw new ConflitoException("Você não pode excluir a própria conta.");
        }

        executarExclusaoUsuario(id);
    }

    @Transactional
    public void executarExclusaoUsuario(Long id) {
        Usuario alvo = usuarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado."));

        if (isAdminPrincipal(alvo)) {
            throw new AcessoNegadoException("O administrador principal não pode ser excluído.");
        }

        // M12: limpa avaliações polimórficas órfãs dos negócios e serviços pertencentes a este usuário
        entityManager.createNativeQuery(
                        "UPDATE solicitacoes_exclusao_avaliacao SET avaliacao_id = NULL " +
                                "WHERE (tipo_alvo = 'EMPREENDEDOR' AND alvo_id IN (SELECT id FROM empreendedores WHERE usuario_id = :uid)) " +
                                "OR (tipo_alvo = 'SERVICO' AND alvo_id IN (SELECT s.id FROM servicos s INNER JOIN empreendedores e ON e.id = s.empreendedor_id WHERE e.usuario_id = :uid))")
                .setParameter("uid", id)
                .executeUpdate();
        entityManager.createNativeQuery(
                        "DELETE FROM avaliacoes " +
                                "WHERE (tipo_alvo = 'EMPREENDEDOR' AND alvo_id IN (SELECT id FROM empreendedores WHERE usuario_id = :uid)) " +
                                "OR (tipo_alvo = 'SERVICO' AND alvo_id IN (SELECT s.id FROM servicos s INNER JOIN empreendedores e ON e.id = s.empreendedor_id WHERE e.usuario_id = :uid))")
                .setParameter("uid", id)
                .executeUpdate();

        // Limpa vínculos com segurança antes da exclusão definitiva
        entityManager.createNativeQuery(
                        "UPDATE solicitacoes_exclusao_negocio SET empreendedor_id = NULL " +
                                "WHERE empreendedor_id IN (SELECT id FROM empreendedores WHERE usuario_id = :uid)")
                .setParameter("uid", id)
                .executeUpdate();
        entityManager.createNativeQuery("DELETE FROM mensagens_moderacao WHERE autor_id = :uid")
                .setParameter("uid", id)
                .executeUpdate();
        entityManager.createNativeQuery("DELETE FROM empreendedores WHERE usuario_id = :uid")
                .setParameter("uid", id)
                .executeUpdate();
        entityManager.createNativeQuery("UPDATE solicitacoes_master SET solicitante_usuario_id = NULL WHERE solicitante_usuario_id = :uid")
                .setParameter("uid", id)
                .executeUpdate();
        entityManager.createNativeQuery("UPDATE denuncias_servico SET usuario_id = NULL WHERE usuario_id = :uid")
                .setParameter("uid", id)
                .executeUpdate();
        entityManager.createNativeQuery("UPDATE mensagens_suporte SET usuario_id = NULL WHERE usuario_id = :uid")
                .setParameter("uid", id)
                .executeUpdate();
        entityManager.createNativeQuery("DELETE FROM solicitacoes_exclusao_avaliacao WHERE solicitante_usuario_id = :uid")
                .setParameter("uid", id)
                .executeUpdate();
        entityManager.createNativeQuery("DELETE FROM solicitacoes_exclusao_negocio WHERE solicitante_usuario_id = :uid")
                .setParameter("uid", id)
                .executeUpdate();
        entityManager.createNativeQuery("DELETE FROM solicitacoes_alteracao_email WHERE usuario_id = :uid")
                .setParameter("uid", id)
                .executeUpdate();
        entityManager.createNativeQuery("DELETE FROM avaliacoes WHERE usuario_id = :uid")
                .setParameter("uid", id)
                .executeUpdate();
        entityManager.createNativeQuery("DELETE FROM notificacoes WHERE usuario_id = :uid")
                .setParameter("uid", id)
                .executeUpdate();
        entityManager.createNativeQuery("DELETE FROM refresh_tokens WHERE usuario_id = :uid")
                .setParameter("uid", id)
                .executeUpdate();
        entityManager.createNativeQuery("DELETE FROM usuarios WHERE id = :uid")
                .setParameter("uid", id)
                .executeUpdate();
    }

    public boolean isAdminPrincipal(Usuario usuario) {
        return usuario != null && usuario.getRole() == Role.ROLE_ADMIN && usuario.isAdminPrincipal();
    }

    private String normalizarFiltro(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }
}
