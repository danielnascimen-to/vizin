package com.vizin.service;

import com.vizin.dto.AlterarRoleUsuarioRequest;
import com.vizin.dto.PaginaResponse;
import com.vizin.dto.UsuarioAdminResponse;
import com.vizin.exception.ConflitoException;
import com.vizin.exception.CredenciaisInvalidasException;
import com.vizin.exception.RecursoNaoEncontradoException;
import com.vizin.model.Role;
import com.vizin.model.Usuario;
import com.vizin.repository.UsuarioRepository;
import com.vizin.security.ContextoAutenticacao;
import com.vizin.security.UsuarioPrincipal;
import com.vizin.util.PageUtils;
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
                .map(UsuarioAdminResponse::fromEntity);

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
            return UsuarioAdminResponse.fromEntity(usuario);
        }

        if (usuario.getRole() == Role.ROLE_ADMIN && request.role() != Role.ROLE_ADMIN) {
            long totalAdminsAtivos = usuarioRepository.countByRoleAndAtivoTrue(Role.ROLE_ADMIN);
            if (totalAdminsAtivos <= 1) {
                throw new ConflitoException("Não é possível remover o último administrador ativo do sistema.");
            }
        }

        if ((request.role()) == Role.ROLE_ADMIN) {
            String emailAlvo = usuario.getEmail() == null ? "" : usuario.getEmail().trim().toLowerCase();
            if (!emailAlvo.endsWith("@vizin.org")) {
                throw new com.vizin.exception.AcessoNegadoException(
                        "Apenas usuários com e-mail @vizin.org podem ser promovidos a administrador."
                );
            }
        }
        usuario.setRole(request.role());
        Usuario salvo = usuarioRepository.save(usuario);
        return UsuarioAdminResponse.fromEntity(salvo);
    }

    private String normalizarFiltro(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }
}
