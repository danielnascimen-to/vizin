package com.vizin.service;

import com.vizin.dto.PaginaResponse;
import com.vizin.dto.ServicoRequest;
import com.vizin.dto.ServicoResponse;
import com.vizin.enums.StatusModeracao;
import com.vizin.exception.AcessoNegadoException;
import com.vizin.exception.ConflitoException;
import com.vizin.exception.CredenciaisInvalidasException;
import com.vizin.exception.RecursoNaoEncontradoException;
import com.vizin.model.Empreendedor;
import com.vizin.model.Servico;
import com.vizin.repository.AvaliacaoRepository;
import com.vizin.repository.DenunciaServicoRepository;
import com.vizin.repository.SolicitacaoExclusaoAvaliacaoRepository;
import com.vizin.repository.EmpreendedorRepository;
import com.vizin.repository.ServicoRepository;
import com.vizin.repository.UsuarioRepository;
import com.vizin.security.ContextoAutenticacao;
import com.vizin.security.UsuarioPrincipal;
import com.vizin.util.PageUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

@Service
public class ServicoService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "id", "titulo", "preco", "categoria", "criadoEm"
    );
    private static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "id");
    private static final Pattern SAFE_DATA_IMAGE_PATTERN = Pattern.compile(
            "^data:image/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$"
    );

    private final ServicoRepository servicoRepository;
    private final EmpreendedorRepository empreendedorRepository;
    private final UsuarioRepository usuarioRepository;
    private final UsuarioAdminService usuarioAdminService;
    private final ContextoAutenticacao contextoAutenticacao;
    private final NotificacaoService notificacaoService;
    private final DenunciaServicoRepository denunciaServicoRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final SolicitacaoExclusaoAvaliacaoRepository solicitacaoExclusaoAvaliacaoRepository;

    public ServicoService(
            ServicoRepository servicoRepository,
            EmpreendedorRepository empreendedorRepository,
            UsuarioRepository usuarioRepository,
            UsuarioAdminService usuarioAdminService,
            ContextoAutenticacao contextoAutenticacao,
            NotificacaoService notificacaoService,
            DenunciaServicoRepository denunciaServicoRepository,
            AvaliacaoRepository avaliacaoRepository,
            SolicitacaoExclusaoAvaliacaoRepository solicitacaoExclusaoAvaliacaoRepository
    ) {
        this.servicoRepository = servicoRepository;
        this.empreendedorRepository = empreendedorRepository;
        this.usuarioRepository = usuarioRepository;
        this.usuarioAdminService = usuarioAdminService;
        this.contextoAutenticacao = contextoAutenticacao;
        this.notificacaoService = notificacaoService;
        this.denunciaServicoRepository = denunciaServicoRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.solicitacaoExclusaoAvaliacaoRepository = solicitacaoExclusaoAvaliacaoRepository;
    }

    @Transactional(readOnly = true)
    public PaginaResponse<ServicoResponse> listar(
            String categoria,
            Long empreendedorId,
            String busca,
            Pageable pageable
    ) {
        return listar(categoria, empreendedorId, null, busca, pageable);
    }

    @Transactional(readOnly = true)
    public PaginaResponse<ServicoResponse> listar(
            String categoria,
            Long empreendedorId,
            Collection<Long> empreendedorIds,
            String busca,
            Pageable pageable
    ) {
        String filtroCategoria = normalizarFiltro(categoria);
        String filtroBusca = normalizarFiltro(busca);
        Pageable safePageable = PageUtils.sanitize(pageable, ALLOWED_SORT_FIELDS, DEFAULT_SORT);

        List<Long> idsNormalizados = empreendedorIds == null
                ? List.of()
                : empreendedorIds.stream().filter(id -> id != null).distinct().toList();
        boolean idsEmpty = idsNormalizados.isEmpty();
        Collection<Long> idsConsulta = idsEmpty ? List.of(-1L) : idsNormalizados;

        Page<ServicoResponse> page = servicoRepository
                .buscarComFiltros(
                        StatusModeracao.APROVADO,
                        filtroCategoria,
                        empreendedorId,
                        idsEmpty,
                        idsConsulta,
                        filtroBusca,
                        safePageable
                )
                .map(ServicoResponse::fromEntity);

        return PaginaResponse.fromPage(page);
    }

    @Transactional(readOnly = true)
    public ServicoResponse buscarPorId(Long id) {
        Servico servico = servicoRepository.buscarPorIdComEmpreendedor(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Serviço não encontrado."));

        Long donoId = servico.getEmpreendedor().getUsuario() != null
                ? servico.getEmpreendedor().getUsuario().getId()
                : null;
        boolean podeGerenciar = contextoAutenticacao.podeGerenciar(donoId);

        if (servico.getEmpreendedor().getStatus() != StatusModeracao.APROVADO && !podeGerenciar) {
            throw new RecursoNaoEncontradoException("Serviço não encontrado.");
        }

        return ServicoResponse.fromEntity(servico);
    }

    @Transactional
    public ServicoResponse criar(ServicoRequest request) {
        Empreendedor empreendedor = empreendedorRepository.buscarPorIdComUsuario(request.empreendedorId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Empreendedor informado não encontrado."));

        validarDonoOuMaster(empreendedor, "Você só pode cadastrar serviços para um empreendedor de sua propriedade.");
        validarEmpreendedorAprovado(empreendedor, "Somente empreendedores aprovados pela moderação podem cadastrar serviços.");

        Servico servico = new Servico();
        aplicarDados(servico, request, empreendedor);

        Servico salvo = servicoRepository.save(servico);
        boolean isAdmin = contextoAutenticacao.obterUsuarioLogado()
                .map(UsuarioPrincipal::isAdmin)
                .orElse(false);
        if (!isAdmin) {
            notificacaoService.notificarAdmins(
                    "ALERTA",
                    "Novo produto/serviço publicado",
                    "\"" + salvo.getTitulo() + "\" (" + salvo.getCategoria() + ") adicionado por " + empreendedor.getNomeNegocio() + ".",
                    "servicos",
                    null,
                    salvo.getId()
            );
        }
        return ServicoResponse.fromEntity(salvo);
    }

    @Transactional
    public ServicoResponse atualizar(Long id, ServicoRequest request) {
        Servico servico = servicoRepository.buscarPorIdComEmpreendedor(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Serviço não encontrado."));

        validarDonoOuMaster(servico.getEmpreendedor(), "Apenas o dono do negócio ou o administrador principal pode alterar este serviço.");

        Empreendedor empreendedor = empreendedorRepository.buscarPorIdComUsuario(request.empreendedorId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Empreendedor informado não encontrado."));

        validarDonoOuMaster(empreendedor, "Você não tem permissão para vincular este serviço a outro empreendedor.");
        validarEmpreendedorAprovado(empreendedor, "Somente empreendedores aprovados pela moderação podem manter serviços publicados.");

        aplicarDados(servico, request, empreendedor);

        Servico atualizado = servicoRepository.save(servico);
        return ServicoResponse.fromEntity(atualizado);
    }

    @Transactional
    public void deletar(Long id) {
        Servico servico = servicoRepository.buscarPorIdComEmpreendedor(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Serviço não encontrado."));

        validarDonoOuMaster(
                servico.getEmpreendedor(),
                "Apenas o dono do negócio ou o administrador principal pode excluir este serviço diretamente. Envie uma solicitação de aprovação."
        );

        Long donoId = servico.getEmpreendedor().getUsuario() != null
                ? servico.getEmpreendedor().getUsuario().getId()
                : null;
        String tituloRemovido = servico.getTitulo();
        String nomeNegocio = servico.getEmpreendedor().getNomeNegocio();
        Long empId = servico.getEmpreendedor().getId();

        denunciaServicoRepository.desvincularEResolverPorServico(
                servico.getId(),
                tituloRemovido,
                servico.getCategoria(),
                nomeNegocio,
                empId
        );
        solicitacaoExclusaoAvaliacaoRepository.desvincularPorAlvo("SERVICO", servico.getId());
        avaliacaoRepository.deleteByTipoAlvoAndAlvoId("SERVICO", servico.getId());
        servicoRepository.deleteById(servico.getId());
        notificacaoService.marcarLidasPorReferencia("servicos", null, servico.getId());

        contextoAutenticacao.obterUsuarioLogado().ifPresent(principal -> {
            if (principal.isAdmin() && donoId != null && !donoId.equals(principal.getId())) {
                notificacaoService.notificarUsuario(
                        donoId,
                        "ALERTA",
                        "Produto/serviço removido pela moderação",
                        "\"" + tituloRemovido + "\" de " + nomeNegocio + " foi removido pela equipe de moderação.",
                        "meus",
                        null,
                        empId
                );
            }
        });
    }

    private void validarDonoOuMaster(Empreendedor empreendedor, String mensagemErro) {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));

        Long donoId = empreendedor.getUsuario() != null ? empreendedor.getUsuario().getId() : null;
        if (donoId != null && donoId.equals(principal.getId())) {
            return;
        }

        boolean isMaster = principal.isAdmin() && usuarioRepository.findById(principal.getId())
                .map(usuarioAdminService::isAdminPrincipal)
                .orElse(false);

        if (!isMaster) {
            throw new AcessoNegadoException(mensagemErro);
        }
    }

    private void validarEmpreendedorAprovado(Empreendedor empreendedor, String mensagemErro) {
        if (empreendedor.getStatus() != StatusModeracao.APROVADO) {
            throw new ConflitoException(mensagemErro);
        }
    }

    private void aplicarDados(Servico entity, ServicoRequest request, Empreendedor empreendedor) {
        entity.setTitulo(request.titulo().trim());
        entity.setDescricao(request.descricao().trim());
        entity.setPreco(request.preco());
        entity.setCategoria(request.categoria().trim());
        entity.setImagemUrl(normalizarImagemUrl(request.imagemUrl()));
        entity.setEmpreendedor(empreendedor);
    }

    private String normalizarImagemUrl(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        String limpo = valor.trim();
        // A4: verifica o limite de tamanho ANTES de executar regex
        if (limpo.length() > 600000) {
            throw new IllegalArgumentException("A imagem enviada é muito grande. Tente uma foto menor.");
        }
        if (limpo.startsWith("http://") || limpo.startsWith("https://")) {
            if (limpo.length() > 1000) {
                throw new IllegalArgumentException("O link da imagem deve ter no máximo 1000 caracteres.");
            }
            return limpo;
        }
        if (SAFE_DATA_IMAGE_PATTERN.matcher(limpo).matches()) {
            return limpo;
        }
        throw new IllegalArgumentException(
                "Formato de imagem inválido. Envie um arquivo PNG, JPG ou WebP ou informe uma URL http(s)://."
        );
    }

    private String normalizarFiltro(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }
}
