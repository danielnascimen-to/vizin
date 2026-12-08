package com.vizin.service;

import com.vizin.dto.EmpreendedorRequest;
import com.vizin.dto.EmpreendedorResponse;
import com.vizin.dto.ModeracaoEmpreendedorRequest;
import com.vizin.dto.PaginaResponse;
import com.vizin.enums.StatusModeracao;
import com.vizin.enums.TipoAtendimento;
import com.vizin.exception.AcessoNegadoException;
import com.vizin.exception.ConflitoException;
import com.vizin.exception.CredenciaisInvalidasException;
import com.vizin.exception.RecursoNaoEncontradoException;
import com.vizin.model.Empreendedor;
import com.vizin.model.Usuario;
import com.vizin.repository.EmpreendedorRepository;
import com.vizin.repository.SolicitacaoExclusaoNegocioRepository;
import com.vizin.repository.UsuarioRepository;
import com.vizin.security.ContextoAutenticacao;
import com.vizin.security.UsuarioPrincipal;
import com.vizin.util.PageUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;
import java.util.regex.Pattern;

@Service
public class EmpreendedorService {

    @PersistenceContext
    private EntityManager entityManager;

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "id", "nome", "nomeNegocio", "ramoAtuacao", "localizacao", "tipoAtendimento", "status", "criadoEm"
    );
    private static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "id");
    private static final Pattern INSTAGRAM_HANDLE_PATTERN = Pattern.compile("^[A-Za-z0-9._]{1,30}$");
    private static final Pattern SAFE_DATA_IMAGE_PATTERN = Pattern.compile(
            "^data:image/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$"
    );
    private static final double LAT_MIN_REGIAO = -23.1;
    private static final double LAT_MAX_REGIAO = -22.6;
    private static final double LNG_MIN_REGIAO = -43.8;
    private static final double LNG_MAX_REGIAO = -42.5;

    private final EmpreendedorRepository repository;
    private final UsuarioRepository usuarioRepository;
    private final SolicitacaoExclusaoNegocioRepository solicitacaoExclusaoNegocioRepository;
    private final UsuarioAdminService usuarioAdminService;
    private final ContextoAutenticacao contextoAutenticacao;
    private final NotificacaoService notificacaoService;

    public EmpreendedorService(
            EmpreendedorRepository repository,
            UsuarioRepository usuarioRepository,
            SolicitacaoExclusaoNegocioRepository solicitacaoExclusaoNegocioRepository,
            UsuarioAdminService usuarioAdminService,
            ContextoAutenticacao contextoAutenticacao,
            NotificacaoService notificacaoService
    ) {
        this.repository = repository;
        this.usuarioRepository = usuarioRepository;
        this.solicitacaoExclusaoNegocioRepository = solicitacaoExclusaoNegocioRepository;
        this.usuarioAdminService = usuarioAdminService;
        this.contextoAutenticacao = contextoAutenticacao;
        this.notificacaoService = notificacaoService;
    }

    @Transactional(readOnly = true)
    public PaginaResponse<EmpreendedorResponse> listarPublicos(
            String ramo,
            String localizacao,
            TipoAtendimento tipoAtendimento,
            String busca,
            Pageable pageable
    ) {
        Pageable safePageable = PageUtils.sanitize(pageable, ALLOWED_SORT_FIELDS, DEFAULT_SORT);
        Page<EmpreendedorResponse> page = repository
                .buscarPorStatusEFiltros(
                        StatusModeracao.APROVADO,
                        normalizarFiltro(ramo),
                        normalizarFiltro(localizacao),
                        tipoAtendimento,
                        normalizarFiltro(busca),
                        safePageable
                )
                .map(this::toResponse);

        return PaginaResponse.fromPage(page);
    }

    @Transactional(readOnly = true)
    public PaginaResponse<EmpreendedorResponse> listarMeus(Pageable pageable) {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));

        Pageable safePageable = PageUtils.sanitize(pageable, ALLOWED_SORT_FIELDS, DEFAULT_SORT);
        Page<EmpreendedorResponse> page = repository
                .buscarPorUsuarioId(principal.getId(), safePageable)
                .map(e -> EmpreendedorResponse.fromEntity(e, true));

        return PaginaResponse.fromPage(page);
    }

    @Transactional(readOnly = true)
    public PaginaResponse<EmpreendedorResponse> listarParaAdmin(
            StatusModeracao status,
            String busca,
            Pageable pageable
    ) {
        Pageable safePageable = PageUtils.sanitize(pageable, ALLOWED_SORT_FIELDS, DEFAULT_SORT);
        Page<EmpreendedorResponse> page = repository
                .buscarParaAdmin(status, normalizarFiltro(busca), safePageable)
                .map(e -> EmpreendedorResponse.fromEntity(e, true));

        return PaginaResponse.fromPage(page);
    }

    @Transactional(readOnly = true)
    public EmpreendedorResponse buscarPorId(Long id) {
        Empreendedor empreendedor = repository.buscarPorIdComUsuario(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Empreendedor não encontrado."));

        boolean podeGerenciar = contextoAutenticacao.podeGerenciar(extrairDonoId(empreendedor));
        if (empreendedor.getStatus() != StatusModeracao.APROVADO && !podeGerenciar) {
            throw new RecursoNaoEncontradoException("Empreendedor não encontrado.");
        }

        return EmpreendedorResponse.fromEntity(empreendedor, podeGerenciar);
    }

    @Transactional
    public EmpreendedorResponse criar(EmpreendedorRequest request) {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));

        String email = request.email().trim().toLowerCase();
        if (repository.existeEmailDeOutroUsuario(email, principal.getId())) {
            throw new ConflitoException("Este e-mail já está em uso por outro empreendedor.");
        }

        Usuario dono = usuarioRepository.findById(principal.getId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário autenticado não encontrado."));

        Empreendedor empreendedor = new Empreendedor();
        aplicarDados(empreendedor, request, email);
        empreendedor.setUsuario(dono);
        empreendedor.setStatus(principal.isAdmin() ? StatusModeracao.APROVADO : StatusModeracao.PENDENTE);
        empreendedor.setMotivoRejeicao(null);

        Empreendedor salvo = repository.save(empreendedor);
        if (!principal.isAdmin()) {
            notificacaoService.notificarAdmins(
                    "ALERTA",
                    "Novo negócio aguardando moderação",
                    "\"" + salvo.getNomeNegocio() + "\" (" + salvo.getRamoAtuacao() + ") enviado por " + salvo.getNome() + ".",
                    "moderacao",
                    "empreendedores",
                    salvo.getId()
            );
        }
        return EmpreendedorResponse.fromEntity(salvo, true);
    }

    @Transactional
    public EmpreendedorResponse atualizar(Long id, EmpreendedorRequest request) {
        Empreendedor empreendedor = repository.buscarPorIdComUsuario(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Empreendedor não encontrado."));

        validarPropriedade(empreendedor, "Você não tem permissão para alterar este empreendedor.");

        String email = request.email().trim().toLowerCase();
        Long donoAtualId = extrairDonoId(empreendedor);
        boolean emailEmConflito = donoAtualId != null
                ? repository.existeEmailDeOutroUsuarioExcluindoId(email, id, donoAtualId)
                : repository.existsByEmailIgnoreCaseAndIdNot(email, id);
        if (emailEmConflito) {
            throw new ConflitoException("Este e-mail já está em uso por outro empreendedor.");
        }

        aplicarDados(empreendedor, request, email);

        boolean isAdmin = contextoAutenticacao.obterUsuarioLogado()
                .map(UsuarioPrincipal::isAdmin)
                .orElse(false);

        if (!isAdmin) {
            empreendedor.setStatus(StatusModeracao.PENDENTE);
            empreendedor.setMotivoRejeicao(null);
        }

        Empreendedor atualizado = repository.save(empreendedor);
        if (!isAdmin) {
            notificacaoService.notificarAdmins(
                    "ALERTA",
                    "Negócio atualizado para revisão",
                    "\"" + atualizado.getNomeNegocio() + "\" foi editado por " + atualizado.getNome() + " e aguarda aprovação.",
                    "moderacao",
                    "empreendedores",
                    atualizado.getId()
            );
        }
        return EmpreendedorResponse.fromEntity(atualizado, true);
    }

    @Transactional
    public EmpreendedorResponse moderar(Long id, ModeracaoEmpreendedorRequest request) {
        Empreendedor empreendedor = repository.buscarPorIdComUsuario(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Empreendedor não encontrado."));

        if (empreendedor.getStatus() == StatusModeracao.APROVADO
                && request.status() != StatusModeracao.APROVADO) {
            UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                    .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));
            boolean isMaster = principal.isAdmin() && usuarioRepository.findById(principal.getId())
                    .map(usuarioAdminService::isAdminPrincipal)
                    .orElse(false);
            if (!isMaster) {
                throw new AcessoNegadoException(
                        "Apenas o administrador principal pode rejeitar ou remover um negócio já aprovado. Envie uma solicitação de exclusão ao Master."
                );
            }
        }

        if (empreendedor.getStatus() == StatusModeracao.APROVADO
                && request.status() != StatusModeracao.APROVADO) {
            UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                    .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));
            boolean isMaster = principal.isAdmin() && usuarioRepository.findById(principal.getId())
                    .map(usuarioAdminService::isAdminPrincipal)
                    .orElse(false);
            if (!isMaster) {
                throw new AcessoNegadoException(
                        "Apenas o administrador principal pode rejeitar ou remover um negócio já aprovado. Envie uma solicitação de exclusão ao Master."
                );
            }
        }

        if (request.status() == StatusModeracao.REJEITADO) {
            if (request.motivoRejeicao() == null || request.motivoRejeicao().isBlank()) {
                throw new IllegalArgumentException("Informe o motivo da rejeição.");
            }
            empreendedor.setStatus(StatusModeracao.REJEITADO);
            empreendedor.setMotivoRejeicao(request.motivoRejeicao().trim());
        } else {
            empreendedor.setStatus(request.status());
            empreendedor.setMotivoRejeicao(null);
        }

        Empreendedor salvo = repository.save(empreendedor);
        notificacaoService.marcarLidasPorReferencia("moderacao", "empreendedores", salvo.getId());
        Long donoId = extrairDonoId(salvo);
        if (donoId != null) {
            if (salvo.getStatus() == StatusModeracao.APROVADO) {
                notificacaoService.notificarUsuario(
                        donoId,
                        "STATUS",
                        "Negócio aprovado na Vizin!",
                        "\"" + salvo.getNomeNegocio() + "\" foi aprovado e já está visível no Mural. Agora você já pode cadastrar produtos e serviços.",
                        "meus",
                        null,
                        salvo.getId()
                );
            } else if (salvo.getStatus() == StatusModeracao.REJEITADO) {
                notificacaoService.notificarUsuario(
                        donoId,
                        "STATUS",
                        "Negócio recusado pela moderação",
                        "\"" + salvo.getNomeNegocio() + "\" precisa de ajustes: " + salvo.getMotivoRejeicao(),
                        "meus",
                        null,
                        salvo.getId()
                );
            }
        }
        return EmpreendedorResponse.fromEntity(salvo, true);
    }

    @Transactional
    public void deletar(Long id) {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));

        Usuario usuario = usuarioRepository.findById(principal.getId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário autenticado não encontrado."));

        Empreendedor empreendedor = repository.buscarPorIdComUsuario(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Empreendedor não encontrado."));

        boolean isMaster = principal.isAdmin() && usuarioAdminService.isAdminPrincipal(usuario);
        Long donoId = extrairDonoId(empreendedor);
        boolean isDono = donoId != null && donoId.equals(principal.getId());
        boolean statusExcluivelPeloDono =
                empreendedor.getStatus() == StatusModeracao.PENDENTE
                        || empreendedor.getStatus() == StatusModeracao.REJEITADO;

        if (isMaster || (isDono && statusExcluivelPeloDono)) {
            executarExclusaoEmpreendedor(id);
            return;
        }

        if (isDono) {
            throw new AcessoNegadoException(
                    "Negócios já aprovados não podem ser excluídos diretamente. Envie uma solicitação de exclusão à moderação."
            );
        }

        if (principal.isAdmin()) {
            throw new AcessoNegadoException(
                    "Apenas o administrador principal pode excluir empreendedores diretamente. Envie uma solicitação de aprovação."
            );
        }

        throw new AcessoNegadoException("Você não tem permissão para excluir este negócio.");
    }

    @Transactional
    public void executarExclusaoEmpreendedor(Long id) {
        Empreendedor empreendedor = repository.buscarPorIdComUsuario(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Empreendedor não encontrado."));

        solicitacaoExclusaoNegocioRepository.desvincularPorEmpreendedorId(id);
        limparAvaliacoesOrfasDoEmpreendedor(empreendedor.getId());
        repository.delete(empreendedor);
        notificacaoService.marcarLidasPorReferencia("moderacao", "empreendedores", id);
    }

    private EmpreendedorResponse toResponse(Empreendedor e) {
        boolean podeVerPrivado = contextoAutenticacao.podeVerEmailCompleto(extrairDonoId(e));
        return EmpreendedorResponse.fromEntity(e, podeVerPrivado);
    }

    private void validarPropriedade(Empreendedor empreendedor, String mensagemErro) {
        if (!contextoAutenticacao.podeGerenciar(extrairDonoId(empreendedor))) {
            throw new AcessoNegadoException(mensagemErro);
        }
    }

    private Long extrairDonoId(Empreendedor empreendedor) {
        return empreendedor.getUsuario() != null ? empreendedor.getUsuario().getId() : null;
    }

    private void aplicarDados(Empreendedor entity, EmpreendedorRequest request, String emailNormalizado) {
        entity.setNome(request.nome().trim());
        entity.setNomeNegocio(request.nomeNegocio().trim());
        entity.setRamoAtuacao(request.ramoAtuacao().trim());
        entity.setTelefone(request.telefone().trim());
        entity.setEmail(emailNormalizado);
        entity.setLocalizacao(request.localizacao().trim());
        boolean exibirEndereco = Boolean.TRUE.equals(request.exibirEnderecoCompleto());
        entity.setExibirEnderecoCompleto(exibirEndereco);

        if (!exibirEndereco) {
            entity.setEnderecoCompleto(null);
            entity.setLatitude(null);
            entity.setLongitude(null);
        } else {
            String enderecoLimpo = (request.enderecoCompleto() == null || request.enderecoCompleto().isBlank())
                    ? null
                    : request.enderecoCompleto().trim();
            if (enderecoLimpo == null) {
                throw new IllegalArgumentException(
                        "Informe o endereço completo (rua e número) ou selecione a opção de exibir apenas o bairro."
                );
            }
            Double lat = request.latitude();
            Double lng = request.longitude();
            if ((lat == null) != (lng == null)) {
                throw new IllegalArgumentException("Coordenadas geográficas incompletas.");
            }
            if (lat != null) {
                if (lat < -90.0 || lat > 90.0 || lng < -180.0 || lng > 180.0) {
                    throw new IllegalArgumentException("Coordenadas geográficas fora do intervalo válido.");
                }
                if (lat < LAT_MIN_REGIAO || lat > LAT_MAX_REGIAO
                        || lng < LNG_MIN_REGIAO || lng > LNG_MAX_REGIAO) {
                    throw new IllegalArgumentException(
                            "Coordenadas fora da área de cobertura (Niterói e região metropolitana do Rio de Janeiro)."
                    );
                }
            }
            entity.setEnderecoCompleto(enderecoLimpo);
            entity.setLatitude(lat);
            entity.setLongitude(lng);
        }
        entity.setTipoAtendimento(
                request.tipoAtendimento() != null ? request.tipoAtendimento() : TipoAtendimento.PRESENCIAL
        );
        entity.setInstagram(normalizarInstagram(request.instagram()));
        entity.setSitePortfolio(normalizarSitePortfolio(request.sitePortfolio()));
        entity.setImagemUrl(normalizarImagemUrl(request.imagemUrl()));
    }

    private String normalizarInstagram(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        String limpo = valor.trim()
                .replaceFirst("(?i)^https?://(www\\.)?instagram\\.com/", "")
                .replaceFirst("[/?#].*$", "")
                .replaceFirst("^@+", "");

        if (!INSTAGRAM_HANDLE_PATTERN.matcher(limpo).matches()) {
            throw new IllegalArgumentException(
                    "Instagram inválido. Informe apenas o @usuário (letras, números, ponto ou underline)."
            );
        }
        return "@" + limpo;
    }

    private String normalizarSitePortfolio(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        String limpo = valor.trim();
        String lower = limpo.toLowerCase();
        if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
            throw new IllegalArgumentException("Link de site/portfólio inválido.");
        }
        if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
            limpo = "https://" + limpo.replaceFirst("^/+", "");
        }
        if (limpo.contains(" ") || limpo.length() > 255) {
            throw new IllegalArgumentException("Informe um link válido para o site/portfólio (sem espaços).");
        }
        return limpo;
    }

    private String normalizarImagemUrl(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        String limpo = valor.trim();
        if (limpo.length() > 600000) {
            throw new IllegalArgumentException("A imagem enviada é muito grande. Tente uma foto menor.");
        }
        if (SAFE_DATA_IMAGE_PATTERN.matcher(limpo).matches()) {
            return limpo;
        }
        String lower = limpo.toLowerCase();
        if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
            throw new IllegalArgumentException("Formato de imagem inválido.");
        }
        if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
            limpo = "https://" + limpo.replaceFirst("^/+", "");
        }
        if (limpo.contains(" ") || limpo.length() > 1000) {
            throw new IllegalArgumentException("O link da imagem é inválido ou excede 1000 caracteres.");
        }
        return limpo;
    }

    private String normalizarFiltro(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }

    private void limparAvaliacoesOrfasDoEmpreendedor(Long empreendedorId) {
        if (entityManager == null || empreendedorId == null) {
            return;
        }
        entityManager.createNativeQuery(
                        "UPDATE solicitacoes_exclusao_avaliacao SET avaliacao_id = NULL " +
                                "WHERE (tipo_alvo = 'EMPREENDEDOR' AND alvo_id = :eid) " +
                                "OR (tipo_alvo = 'SERVICO' AND alvo_id IN (SELECT id FROM servicos WHERE empreendedor_id = :eid))")
                .setParameter("eid", empreendedorId)
                .executeUpdate();
        entityManager.createNativeQuery(
                        "DELETE FROM avaliacoes " +
                                "WHERE (tipo_alvo = 'EMPREENDEDOR' AND alvo_id = :eid) " +
                                "OR (tipo_alvo = 'SERVICO' AND alvo_id IN (SELECT id FROM servicos WHERE empreendedor_id = :eid))")
                .setParameter("eid", empreendedorId)
                .executeUpdate();
    }
}
