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
import com.vizin.repository.UsuarioRepository;
import com.vizin.security.ContextoAutenticacao;
import com.vizin.security.UsuarioPrincipal;
import com.vizin.util.PageUtils;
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
    private final ContextoAutenticacao contextoAutenticacao;

    @Value("${app.admin.email:}")
    private String adminPrincipalEmail;

    public UsuarioAdminService(
            UsuarioRepository usuarioRepository,
            ContextoAutenticacao contextoAutenticacao
    ) {
        this.usuarioRepository = usuarioRepository;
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
        Usuario salvo = usuarioRepository.save(usuario);
        return UsuarioAdminResponse.fromEntity(salvo, isAdminPrincipal(salvo));
    }

    private boolean isAdminPrincipal(Usuario usuario) {
        if (usuario == null || usuario.getEmail() == null) return false;
        if (adminPrincipalEmail == null || adminPrincipalEmail.isBlank()) return false;
        return usuario.getEmail().trim().equalsIgnoreCase(adminPrincipalEmail.trim());
    }

    private String normalizarFiltro(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }
}
