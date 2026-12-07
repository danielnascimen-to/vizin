package com.vizin.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vizin.dto.CursoRequest;
import com.vizin.dto.DecisaoMasterRequest;
import com.vizin.dto.SolicitarCriarCursoRequest;
import com.vizin.dto.SolicitacaoMasterResponse;
import com.vizin.dto.SolicitacaoMotivoRequest;
import com.vizin.exception.AcessoNegadoException;
import com.vizin.exception.ConflitoException;
import com.vizin.exception.CredenciaisInvalidasException;
import com.vizin.exception.RecursoNaoEncontradoException;
import com.vizin.model.Curso;
import com.vizin.model.Empreendedor;
import com.vizin.model.Role;
import com.vizin.model.Servico;
import com.vizin.model.SolicitacaoMaster;
import com.vizin.model.Usuario;
import com.vizin.repository.CursoRepository;
import com.vizin.repository.EmpreendedorRepository;
import com.vizin.repository.ServicoRepository;
import com.vizin.repository.SolicitacaoMasterRepository;
import com.vizin.repository.UsuarioRepository;
import com.vizin.security.ContextoAutenticacao;
import com.vizin.security.UsuarioPrincipal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class SolicitacaoMasterService {

    public static final String ACAO_CRIAR_CURSO = "CRIAR_CURSO";
    public static final String ACAO_EXCLUIR_CURSO = "EXCLUIR_CURSO";
    public static final String ACAO_EXCLUIR_USUARIO = "EXCLUIR_USUARIO";
    public static final String ACAO_EXCLUIR_EMPREENDEDOR = "EXCLUIR_EMPREENDEDOR";
    public static final String ACAO_EXCLUIR_SERVICO = "EXCLUIR_SERVICO";

    private final SolicitacaoMasterRepository repository;
    private final UsuarioRepository usuarioRepository;
    private final CursoRepository cursoRepository;
    private final EmpreendedorRepository empreendedorRepository;
    private final ServicoRepository servicoRepository;
    private final CursoService cursoService;
    private final UsuarioAdminService usuarioAdminService;
    private final EmpreendedorService empreendedorService;
    private final ServicoService servicoService;
    private final ContextoAutenticacao contextoAutenticacao;
    private final NotificacaoService notificacaoService;
    private final ObjectMapper objectMapper;

    @Value("${app.admin.email:}")
    private String adminPrincipalEmail;

    public SolicitacaoMasterService(
            SolicitacaoMasterRepository repository,
            UsuarioRepository usuarioRepository,
            CursoRepository cursoRepository,
            EmpreendedorRepository empreendedorRepository,
            ServicoRepository servicoRepository,
            CursoService cursoService,
            UsuarioAdminService usuarioAdminService,
            EmpreendedorService empreendedorService,
            ServicoService servicoService,
            ContextoAutenticacao contextoAutenticacao,
            NotificacaoService notificacaoService,
            ObjectMapper objectMapper
    ) {
        this.repository = repository;
        this.usuarioRepository = usuarioRepository;
        this.cursoRepository = cursoRepository;
        this.empreendedorRepository = empreendedorRepository;
        this.servicoRepository = servicoRepository;
        this.cursoService = cursoService;
        this.usuarioAdminService = usuarioAdminService;
        this.empreendedorService = empreendedorService;
        this.servicoService = servicoService;
        this.contextoAutenticacao = contextoAutenticacao;
        this.notificacaoService = notificacaoService;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public SolicitacaoMasterResponse solicitarCriarCurso(SolicitarCriarCursoRequest request) {
        Usuario solicitante = obterAdminAutenticado();
        String linkNormalizado = CursoService.normalizarLinkAcesso(request.linkAcesso());

        CursoRequest payloadCurso = new CursoRequest(
                request.titulo().trim(),
                request.descricao().trim(),
                request.instrutor().trim(),
                request.cargaHoraria(),
                request.categoria().trim(),
                linkNormalizado
        );

        String json;
        try {
            json = objectMapper.writeValueAsString(payloadCurso);
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException("Não foi possível serializar os dados do curso.");
        }

        SolicitacaoMaster sol = new SolicitacaoMaster();
        sol.setTipoAcao(ACAO_CRIAR_CURSO);
        sol.setAlvoId(null);
        sol.setAlvoResumo(payloadCurso.titulo() + " (" + payloadCurso.categoria() + " • " + payloadCurso.cargaHoraria() + "h)");
        sol.setDadosJson(json);
        sol.setMotivo(limparOpcional(request.motivo()));
        sol.setSolicitanteUsuarioId(solicitante.getId());
        sol.setSolicitanteNome(solicitante.getNome());
        sol.setStatus("PENDENTE");

        SolicitacaoMaster salva = repository.save(sol);
        notificarMaster(
                "Aprovação pendente: Novo curso",
                solicitante.getNome() + " solicitou publicar o curso \"" + payloadCurso.titulo() + "\".",
                salva.getId()
        );

        return SolicitacaoMasterResponse.fromEntity(salva);
    }

    @Transactional
    public SolicitacaoMasterResponse solicitarExcluirCurso(Long cursoId, SolicitacaoMotivoRequest request) {
        Usuario solicitante = obterAdminAutenticado();
        Curso curso = cursoRepository.findById(cursoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Curso não encontrado."));

        if (repository.existsByTipoAcaoAndAlvoIdAndStatus(ACAO_EXCLUIR_CURSO, cursoId, "PENDENTE")) {
            throw new ConflitoException("Já existe uma solicitação pendente para excluir este curso.");
        }

        SolicitacaoMaster sol = new SolicitacaoMaster();
        sol.setTipoAcao(ACAO_EXCLUIR_CURSO);
        sol.setAlvoId(curso.getId());
        sol.setAlvoResumo(curso.getTitulo() + " (" + curso.getCategoria() + ")");
        sol.setMotivo(request != null ? limparOpcional(request.motivo()) : null);
        sol.setSolicitanteUsuarioId(solicitante.getId());
        sol.setSolicitanteNome(solicitante.getNome());
        sol.setStatus("PENDENTE");

        SolicitacaoMaster salva = repository.save(sol);
        notificarMaster(
                "Aprovação pendente: Exclusão de curso",
                solicitante.getNome() + " solicitou excluir o curso \"" + curso.getTitulo() + "\".",
                salva.getId()
        );

        return SolicitacaoMasterResponse.fromEntity(salva);
    }

    @Transactional
    public SolicitacaoMasterResponse solicitarExcluirUsuarioComum(Long usuarioId, SolicitacaoMotivoRequest request) {
        Usuario solicitante = obterAdminAutenticado();
        Usuario alvo = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado."));

        if (alvo.getRole() != Role.ROLE_USER) {
            throw new AcessoNegadoException(
                    "Administradores podem solicitar apenas a exclusão de usuários comuns."
            );
        }

        if (repository.existsByTipoAcaoAndAlvoIdAndStatus(ACAO_EXCLUIR_USUARIO, usuarioId, "PENDENTE")) {
            throw new ConflitoException("Já existe uma solicitação pendente para excluir este usuário.");
        }

        SolicitacaoMaster sol = new SolicitacaoMaster();
        sol.setTipoAcao(ACAO_EXCLUIR_USUARIO);
        sol.setAlvoId(alvo.getId());
        sol.setAlvoResumo(alvo.getNome() + " (" + alvo.getEmail() + ")");
        sol.setMotivo(request != null ? limparOpcional(request.motivo()) : null);
        sol.setSolicitanteUsuarioId(solicitante.getId());
        sol.setSolicitanteNome(solicitante.getNome());
        sol.setStatus("PENDENTE");

        SolicitacaoMaster salva = repository.save(sol);
        notificarMaster(
                "Aprovação pendente: Exclusão de usuário",
                solicitante.getNome() + " solicitou excluir o usuário " + alvo.getNome() + " (" + alvo.getEmail() + ").",
                salva.getId()
        );

        return SolicitacaoMasterResponse.fromEntity(salva);
    }

    @Transactional
    public SolicitacaoMasterResponse solicitarExcluirEmpreendedor(Long empreendedorId, SolicitacaoMotivoRequest request) {
        Usuario solicitante = obterAdminAutenticado();
        Empreendedor emp = empreendedorRepository.buscarPorIdComUsuario(empreendedorId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Empreendedor não encontrado."));

        if (repository.existsByTipoAcaoAndAlvoIdAndStatus(ACAO_EXCLUIR_EMPREENDEDOR, empreendedorId, "PENDENTE")) {
            throw new ConflitoException("Já existe uma solicitação pendente para excluir este empreendedor.");
        }

        SolicitacaoMaster sol = new SolicitacaoMaster();
        sol.setTipoAcao(ACAO_EXCLUIR_EMPREENDEDOR);
        sol.setAlvoId(emp.getId());
        sol.setAlvoResumo(emp.getNomeNegocio() + " (" + emp.getRamoAtuacao() + " • " + emp.getNome() + ")");
        sol.setMotivo(request != null ? limparOpcional(request.motivo()) : null);
        sol.setSolicitanteUsuarioId(solicitante.getId());
        sol.setSolicitanteNome(solicitante.getNome());
        sol.setStatus("PENDENTE");

        SolicitacaoMaster salva = repository.save(sol);
        notificarMaster(
                "Aprovação pendente: Exclusão de empreendedor",
                solicitante.getNome() + " solicitou excluir o negócio \"" + emp.getNomeNegocio() + "\".",
                salva.getId()
        );

        return SolicitacaoMasterResponse.fromEntity(salva);
    }

    @Transactional
    public SolicitacaoMasterResponse solicitarExcluirServico(Long servicoId, SolicitacaoMotivoRequest request) {
        Usuario solicitante = obterAdminAutenticado();
        Servico srv = servicoRepository.buscarPorIdComEmpreendedor(servicoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Serviço não encontrado."));

        if (repository.existsByTipoAcaoAndAlvoIdAndStatus(ACAO_EXCLUIR_SERVICO, servicoId, "PENDENTE")) {
            throw new ConflitoException("Já existe uma solicitação pendente para excluir este serviço.");
        }

        String nomeNegocio = srv.getEmpreendedor() != null ? srv.getEmpreendedor().getNomeNegocio() : "Negócio";

        SolicitacaoMaster sol = new SolicitacaoMaster();
        sol.setTipoAcao(ACAO_EXCLUIR_SERVICO);
        sol.setAlvoId(srv.getId());
        sol.setAlvoResumo(srv.getTitulo() + " (" + nomeNegocio + ")");
        sol.setMotivo(request != null ? limparOpcional(request.motivo()) : null);
        sol.setSolicitanteUsuarioId(solicitante.getId());
        sol.setSolicitanteNome(solicitante.getNome());
        sol.setStatus("PENDENTE");

        SolicitacaoMaster salva = repository.save(sol);
        notificarMaster(
                "Aprovação pendente: Exclusão de serviço",
                solicitante.getNome() + " solicitou excluir o serviço \"" + srv.getTitulo() + "\" (" + nomeNegocio + ").",
                salva.getId()
        );

        return SolicitacaoMasterResponse.fromEntity(salva);
    }

    @Transactional(readOnly = true)
    public List<SolicitacaoMasterResponse> listar(String status, String tipoAcao, String busca) {
        Usuario caller = obterAdminAutenticado();
        boolean master = usuarioAdminService.isAdminPrincipal(caller);

        String filtroStatus = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        String filtroTipo = (tipoAcao == null || tipoAcao.isBlank()) ? null : tipoAcao.trim().toUpperCase();
        String filtroBusca = (busca == null || busca.isBlank()) ? null : busca.trim();
        Long solicitanteId = master ? null : caller.getId();

        return repository.listarFiltrado(filtroStatus, filtroTipo, solicitanteId, filtroBusca)
                .stream()
                .map(SolicitacaoMasterResponse::fromEntity)
                .toList();
    }

    @Transactional
    public SolicitacaoMasterResponse decidir(Long id, DecisaoMasterRequest request) {
        Usuario caller = obterAdminAutenticado();
        if (!usuarioAdminService.isAdminPrincipal(caller)) {
            throw new AcessoNegadoException("Apenas o administrador principal pode aprovar ou rejeitar estas solicitações.");
        }

        SolicitacaoMaster sol = repository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Solicitação não encontrada."));

        if (!"PENDENTE".equals(sol.getStatus())) {
            throw new ConflitoException("Esta solicitação já foi analisada anteriormente.");
        }

        String decisao = request.status().trim().toUpperCase();
        if (!decisao.equals("APROVADA") && !decisao.equals("REJEITADA")) {
            throw new IllegalArgumentException("Status inválido. Use APROVADA ou REJEITADA.");
        }

        String resposta = limparOpcional(request.respostaMaster());

        if ("APROVADA".equals(decisao)) {
            executarAcaoAprovada(sol);
        }

        sol.setStatus(decisao);
        sol.setRespostaMaster(resposta);
        sol.setDecididoPorUsuarioId(caller.getId());
        sol.setResolvidoEm(LocalDateTime.now());
        SolicitacaoMaster salva = repository.save(sol);
        notificacaoService.marcarLidasPorReferencia("usuarios", "aprovacoes_master", salva.getId());

        if (sol.getSolicitanteUsuarioId() != null) {
            String tituloNotif = "APROVADA".equals(decisao)
                    ? "Solicitação aprovada pelo Master"
                    : "Solicitação rejeitada pelo Master";
            String descNotif = "Pedido #" + sol.getId() + " (" + sol.getAlvoResumo() + ") foi "
                    + ("APROVADA".equals(decisao) ? "aprovado e executado." : "rejeitado.")
                    + (resposta != null ? " Observação: " + resposta : "");

            notificacaoService.notificarUsuario(
                    sol.getSolicitanteUsuarioId(),
                    "STATUS",
                    tituloNotif,
                    descNotif,
                    "usuarios",
                    "aprovacoes_master",
                    sol.getId()
            );
        }

        return SolicitacaoMasterResponse.fromEntity(salva);
    }

    private void executarAcaoAprovada(SolicitacaoMaster sol) {
        switch (sol.getTipoAcao()) {
            case ACAO_CRIAR_CURSO -> {
                if (sol.getDadosJson() == null || sol.getDadosJson().isBlank()) {
                    throw new IllegalArgumentException("Dados do curso ausentes na solicitação.");
                }
                try {
                    CursoRequest cursoReq = objectMapper.readValue(sol.getDadosJson(), CursoRequest.class);
                    cursoService.criarAprovadoPorMaster(cursoReq);
                } catch (JsonProcessingException e) {
                    throw new IllegalArgumentException("Falha ao ler os dados do curso solicitado.");
                }
            }
            case ACAO_EXCLUIR_CURSO -> {
                if (sol.getAlvoId() != null) {
                    cursoService.deletarAprovadoPorMaster(sol.getAlvoId());
                }
            }
            case ACAO_EXCLUIR_USUARIO -> {
                if (sol.getAlvoId() != null) {
                    Usuario alvo = usuarioRepository.findById(sol.getAlvoId()).orElse(null);
                    if (alvo != null) {
                        if (alvo.getRole() != Role.ROLE_USER) {
                            throw new AcessoNegadoException("O usuário alvo não é mais um usuário comum.");
                        }
                        usuarioAdminService.executarExclusaoUsuario(alvo.getId());
                    }
                }
            }
            case ACAO_EXCLUIR_EMPREENDEDOR -> {
                if (sol.getAlvoId() != null && empreendedorRepository.existsById(sol.getAlvoId())) {
                    empreendedorService.executarExclusaoEmpreendedor(sol.getAlvoId());
                }
            }
            case ACAO_EXCLUIR_SERVICO -> {
                if (sol.getAlvoId() != null && servicoRepository.existsById(sol.getAlvoId())) {
                    servicoService.deletar(sol.getAlvoId());
                }
            }
            default -> throw new IllegalArgumentException("Tipo de ação desconhecido: " + sol.getTipoAcao());
        }
    }

    private void notificarMaster(String titulo, String descricao, Long referenciaId) {
        List<Usuario> masters = usuarioRepository.findByAdminPrincipalTrueAndAtivoTrue();
        if (!masters.isEmpty()) {
            for (Usuario master : masters) {
                notificacaoService.notificarUsuario(
                        master.getId(),
                        "ALERTA",
                        titulo,
                        descricao,
                        "usuarios",
                        "aprovacoes_master",
                        referenciaId
                );
            }
            return;
        }
        notificacaoService.notificarAdmins(
                "ALERTA",
                titulo,
                descricao,
                "usuarios",
                "aprovacoes_master",
                referenciaId
        );
    }

    private Usuario obterAdminAutenticado() {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));
        return usuarioRepository.findById(principal.getId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário autenticado não encontrado."));
    }

    private String limparOpcional(String valor) {
        return (valor == null || valor.isBlank()) ? null : valor.trim();
    }
}
