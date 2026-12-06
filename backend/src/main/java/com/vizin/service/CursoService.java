package com.vizin.service;

import com.vizin.dto.CursoRequest;
import com.vizin.dto.CursoResponse;
import com.vizin.dto.PaginaResponse;
import com.vizin.exception.AcessoNegadoException;
import com.vizin.exception.CredenciaisInvalidasException;
import com.vizin.exception.RecursoNaoEncontradoException;
import com.vizin.model.Curso;
import com.vizin.model.Usuario;
import com.vizin.repository.CursoRepository;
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
public class CursoService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "id", "titulo", "instrutor", "cargaHoraria", "categoria", "criadoEm"
    );
    private static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "id");

    private final CursoRepository repository;
    private final UsuarioRepository usuarioRepository;
    private final ContextoAutenticacao contextoAutenticacao;

    @Value("${app.admin.email:}")
    private String adminPrincipalEmail;

    public CursoService(
            CursoRepository repository,
            UsuarioRepository usuarioRepository,
            ContextoAutenticacao contextoAutenticacao
    ) {
        this.repository = repository;
        this.usuarioRepository = usuarioRepository;
        this.contextoAutenticacao = contextoAutenticacao;
    }

    @Transactional(readOnly = true)
    public PaginaResponse<CursoResponse> listar(String categoria, String busca, Pageable pageable) {
        String filtroCategoria = normalizarFiltro(categoria);
        String filtroBusca = normalizarFiltro(busca);
        Pageable safePageable = PageUtils.sanitize(pageable, ALLOWED_SORT_FIELDS, DEFAULT_SORT);

        Page<CursoResponse> page = repository
                .buscarComFiltros(filtroCategoria, filtroBusca, safePageable)
                .map(CursoResponse::fromEntity);

        return PaginaResponse.fromPage(page);
    }

    @Transactional(readOnly = true)
    public CursoResponse buscarPorId(Long id) {
        Curso curso = repository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Curso não encontrado."));
        return CursoResponse.fromEntity(curso);
    }

    @Transactional
    public CursoResponse criar(CursoRequest request) {
        exigirAdminPrincipal("Apenas o administrador principal pode publicar cursos diretamente. Envie uma solicitação de aprovação.");
        return salvarCurso(new Curso(), request);
    }

    @Transactional
    public CursoResponse atualizar(Long id, CursoRequest request) {
        exigirAdminPrincipal("Apenas o administrador principal pode editar cursos diretamente.");
        Curso curso = repository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Curso não encontrado."));
        return salvarCurso(curso, request);
    }

    @Transactional
    public void deletar(Long id) {
        exigirAdminPrincipal("Apenas o administrador principal pode excluir cursos diretamente. Envie uma solicitação de aprovação.");
        if (!repository.existsById(id)) {
            throw new RecursoNaoEncontradoException("Curso não encontrado.");
        }
        repository.deleteById(id);
    }

    @Transactional
    public CursoResponse criarAprovadoPorMaster(CursoRequest request) {
        return salvarCurso(new Curso(), request);
    }

    @Transactional
    public void deletarAprovadoPorMaster(Long id) {
        if (repository.existsById(id)) {
            repository.deleteById(id);
        }
    }

    private CursoResponse salvarCurso(Curso entity, CursoRequest request) {
        entity.setTitulo(request.titulo().trim());
        entity.setDescricao(request.descricao().trim());
        entity.setInstrutor(request.instrutor().trim());
        entity.setCargaHoraria(request.cargaHoraria());
        entity.setCategoria(request.categoria().trim());
        entity.setLinkAcesso(normalizarLinkAcesso(request.linkAcesso()));
        return CursoResponse.fromEntity(repository.save(entity));
    }

    public static String normalizarLinkAcesso(String valor) {
        if (valor == null || valor.isBlank()) {
            throw new IllegalArgumentException("O link de acesso é obrigatório.");
        }
        String limpo = valor.trim();
        String lower = limpo.toLowerCase();
        if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
            throw new IllegalArgumentException("Link de acesso inválido.");
        }
        if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
            limpo = "https://" + limpo.replaceFirst("^/+", "");
        }
        if (limpo.contains(" ") || limpo.length() > 255) {
            throw new IllegalArgumentException("Informe um link válido sem espaços (máx. 255 caracteres).");
        }
        return limpo;
    }

    private void exigirAdminPrincipal(String mensagem) {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));
        Usuario usuario = usuarioRepository.findById(principal.getId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado."));
        if (!isAdminPrincipal(usuario)) {
            throw new AcessoNegadoException(mensagem);
        }
    }

    private boolean isAdminPrincipal(Usuario u) {
        if (u == null || u.getEmail() == null) return false;
        if (adminPrincipalEmail == null || adminPrincipalEmail.isBlank()) return false;
        return u.getEmail().trim().equalsIgnoreCase(adminPrincipalEmail.trim());
    }

    private String normalizarFiltro(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }
}
