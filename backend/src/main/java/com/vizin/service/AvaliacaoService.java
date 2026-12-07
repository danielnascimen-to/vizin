package com.vizin.service;

import com.vizin.dto.AvaliacaoItemResponse;
import com.vizin.dto.AvaliacaoRequest;
import com.vizin.dto.AvaliacaoResumoResponse;
import com.vizin.dto.AvaliacoesListaResponse;
import com.vizin.dto.DecisaoExclusaoAvaliacaoRequest;
import com.vizin.dto.SolicitacaoExclusaoAvaliacaoRequest;
import com.vizin.dto.SolicitacaoExclusaoAvaliacaoResponse;
import com.vizin.enums.StatusModeracao;
import com.vizin.exception.AcessoNegadoException;
import com.vizin.exception.ConflitoException;
import com.vizin.exception.CredenciaisInvalidasException;
import com.vizin.exception.RecursoNaoEncontradoException;
import com.vizin.model.Avaliacao;
import com.vizin.model.Empreendedor;
import com.vizin.model.Servico;
import com.vizin.model.SolicitacaoExclusaoAvaliacao;
import com.vizin.model.Usuario;
import com.vizin.repository.AvaliacaoRepository;
import com.vizin.repository.EmpreendedorRepository;
import com.vizin.repository.ServicoRepository;
import com.vizin.repository.SolicitacaoExclusaoAvaliacaoRepository;
import com.vizin.repository.UsuarioRepository;
import com.vizin.security.ContextoAutenticacao;
import com.vizin.security.UsuarioPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AvaliacaoService {

    private final AvaliacaoRepository avaliacaoRepository;
    private final SolicitacaoExclusaoAvaliacaoRepository solicitacaoRepository;
    private final EmpreendedorRepository empreendedorRepository;
    private final ServicoRepository servicoRepository;
    private final UsuarioRepository usuarioRepository;
    private final UsuarioAdminService usuarioAdminService;
    private final ContextoAutenticacao contextoAutenticacao;
    private final NotificacaoService notificacaoService;

    public AvaliacaoService(
            AvaliacaoRepository avaliacaoRepository,
            SolicitacaoExclusaoAvaliacaoRepository solicitacaoRepository,
            EmpreendedorRepository empreendedorRepository,
            ServicoRepository servicoRepository,
            UsuarioRepository usuarioRepository,
            UsuarioAdminService usuarioAdminService,
            ContextoAutenticacao contextoAutenticacao,
            NotificacaoService notificacaoService
    ) {
        this.avaliacaoRepository = avaliacaoRepository;
        this.solicitacaoRepository = solicitacaoRepository;
        this.empreendedorRepository = empreendedorRepository;
        this.servicoRepository = servicoRepository;
        this.usuarioRepository = usuarioRepository;
        this.usuarioAdminService = usuarioAdminService;
        this.contextoAutenticacao = contextoAutenticacao;
        this.notificacaoService = notificacaoService;
    }

    @Transactional(readOnly = true)
    public Map<Long, AvaliacaoResumoResponse> listarResumos(String tipoBruto, List<Long> ids) {
        String tipo = normalizarTipo(tipoBruto);
        boolean vazio = ids == null || ids.isEmpty();
        List<Long> listaIds = vazio ? List.of(-1L) : ids;

        Map<Long, AvaliacaoResumoResponse> mapa = new LinkedHashMap<>();
        for (Object[] row : avaliacaoRepository.calcularResumos(tipo, vazio, listaIds)) {
            Long alvoId = ((Number) row[0]).longValue();
            double mediaBruta = row[1] != null ? ((Number) row[1]).doubleValue() : 0.0;
            long total = row[2] != null ? ((Number) row[2]).longValue() : 0L;
            double media = BigDecimal.valueOf(mediaBruta).setScale(1, RoundingMode.HALF_UP).doubleValue();
            mapa.put(alvoId, new AvaliacaoResumoResponse(alvoId, media, total));
        }
        return mapa;
    }

    @Transactional(readOnly = true)
    public AvaliacoesListaResponse listarPorAlvo(String tipoBruto, Long alvoId) {
        String tipo = normalizarTipo(tipoBruto);
        AlvoInfo alvo = validarAlvoExiste(tipo, alvoId);

        Optional<UsuarioPrincipal> optUser = contextoAutenticacao.obterUsuarioLogado();
        Long userId = optUser.map(UsuarioPrincipal::getId).orElse(null);
        boolean isAdminPrincipal = optUser
                .filter(UsuarioPrincipal::isAdmin)
                .flatMap(p -> usuarioRepository.findById(p.getId()))
                .map(usuarioAdminService::isAdminPrincipal)
                .orElse(false);
        boolean ehDonoAlvo = userId != null && alvo.donoId() != null && alvo.donoId().equals(userId);

        List<Avaliacao> lista = avaliacaoRepository.findByTipoAlvoAndAlvoIdOrderByAtualizadoEmDescIdDesc(tipo, alvoId);

        Set<Long> pendentesExclusao = lista.isEmpty()
                ? Collections.emptySet()
                : solicitacaoRepository
                        .findByAvaliacaoIdInAndStatus(
                                lista.stream().map(Avaliacao::getId).toList(),
                                "PENDENTE"
                        )
                        .stream()
                        .map(SolicitacaoExclusaoAvaliacao::getAvaliacaoId)
                        .collect(Collectors.toSet());

        double soma = lista.stream().mapToInt(Avaliacao::getNota).sum();
        long total = lista.size();
        double media = total == 0
                ? 0.0
                : BigDecimal.valueOf(soma / total).setScale(1, RoundingMode.HALF_UP).doubleValue();

        List<AvaliacaoItemResponse> itens = lista.stream()
                .map(a -> AvaliacaoItemResponse.fromEntity(
                        a,
                        userId,
                        isAdminPrincipal,
                        ehDonoAlvo,
                        pendentesExclusao.contains(a.getId())
                ))
                .toList();

        AvaliacaoItemResponse minha = userId == null
                ? null
                : itens.stream()
                        .filter(i -> userId.equals(i.usuarioId()))
                        .findFirst()
                        .orElse(null);

        return new AvaliacoesListaResponse(tipo, alvoId, media, total, ehDonoAlvo, minha, itens);
    }

    @Transactional
    public AvaliacoesListaResponse avaliar(String tipoBruto, Long alvoId, AvaliacaoRequest request) {
        String tipo = normalizarTipo(tipoBruto);
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Faça login para avaliar e comentar."));

        AlvoInfo alvo = validarAlvoExiste(tipo, alvoId);
        if (alvo.donoId() != null && alvo.donoId().equals(principal.getId())) {
            throw new AcessoNegadoException("Você não pode avaliar o próprio negócio ou serviço.");
        }

        Usuario usuario = usuarioRepository.findById(principal.getId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado."));

        Optional<Avaliacao> existente = avaliacaoRepository
                .findByTipoAlvoAndAlvoIdAndUsuarioId(tipo, alvoId, principal.getId());

        boolean novaAvaliacao = existente.isEmpty();
        Avaliacao entity = existente.orElseGet(Avaliacao::new);
        entity.setTipoAlvo(tipo);
        entity.setAlvoId(alvoId);
        entity.setUsuarioId(usuario.getId());
        entity.setAutorNome(usuario.getNome());
        entity.setNota(request.nota());
        entity.setComentario(request.comentario().trim());

        avaliacaoRepository.save(entity);

        if (novaAvaliacao && alvo.donoId() != null) {
            String estrelas = "★".repeat(request.nota()) + "☆".repeat(5 - request.nota());
            notificacaoService.notificarUsuario(
                    alvo.donoId(),
                    "SISTEMA",
                    "Nova avaliação (" + estrelas + ") • " + alvo.titulo(),
                    usuario.getNome() + ": \"" + entity.getComentario() + "\"",
                    tipo.equals("EMPREENDEDOR") ? "mural" : "servicos",
                    "avaliacoes",
                    alvoId
            );
        }

        return listarPorAlvo(tipo, alvoId);
    }

    @Transactional
    public SolicitacaoExclusaoAvaliacaoResponse solicitarExclusao(
            Long avaliacaoId,
            SolicitacaoExclusaoAvaliacaoRequest request
    ) {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Faça login para solicitar a exclusão."));

        Avaliacao avaliacao = avaliacaoRepository.findById(avaliacaoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Avaliação não encontrada."));

        AlvoInfo alvo = validarAlvoExiste(avaliacao.getTipoAlvo(), avaliacao.getAlvoId());
        if (alvo.donoId() == null || !alvo.donoId().equals(principal.getId())) {
            throw new AcessoNegadoException(
                    "Somente o empreendedor responsável por este negócio ou serviço pode solicitar a exclusão."
            );
        }

        if (solicitacaoRepository.existsByAvaliacaoIdAndStatus(avaliacaoId, "PENDENTE")) {
            throw new ConflitoException("Já existe uma solicitação de exclusão em análise para esta avaliação.");
        }

        Usuario solicitante = usuarioRepository.findById(principal.getId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado."));

        SolicitacaoExclusaoAvaliacao sol = new SolicitacaoExclusaoAvaliacao();
        sol.setAvaliacaoId(avaliacao.getId());
        sol.setTipoAlvo(avaliacao.getTipoAlvo());
        sol.setAlvoId(avaliacao.getAlvoId());
        sol.setAlvoTituloSnapshot(alvo.titulo());
        sol.setAvaliacaoAutorSnapshot(avaliacao.getAutorNome());
        sol.setAvaliacaoNotaSnapshot(avaliacao.getNota());
        sol.setAvaliacaoComentarioSnapshot(avaliacao.getComentario());
        sol.setSolicitanteUsuarioId(solicitante.getId());
        sol.setSolicitanteNome(solicitante.getNome());
        sol.setMotivo(request.motivo().trim());
        sol.setStatus("PENDENTE");

        SolicitacaoExclusaoAvaliacao salva = solicitacaoRepository.save(sol);

        notificacaoService.notificarAdmins(
                "ALERTA",
                "Pedido de exclusão de avaliação • " + alvo.titulo(),
                solicitante.getNome() + " solicitou remover o comentário de " + avaliacao.getAutorNome()
                        + ". Motivo: " + salva.getMotivo(),
                "moderacao",
                "avaliacoes",
                salva.getId()
        );

        return SolicitacaoExclusaoAvaliacaoResponse.fromEntity(salva);
    }

    @Transactional(readOnly = true)
    public List<SolicitacaoExclusaoAvaliacaoResponse> listarSolicitacoesExclusaoAdmin(String status, String busca) {
        String filtroStatus = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        String filtroBusca = (busca == null || busca.isBlank()) ? null : busca.trim();
        return solicitacaoRepository.listarParaAdmin(filtroStatus, filtroBusca)
                .stream()
                .map(SolicitacaoExclusaoAvaliacaoResponse::fromEntity)
                .toList();
    }

    @Transactional
    public SolicitacaoExclusaoAvaliacaoResponse decidirSolicitacaoExclusao(
            Long solicitacaoId,
            DecisaoExclusaoAvaliacaoRequest request
    ) {
        UsuarioPrincipal decisor = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));

        SolicitacaoExclusaoAvaliacao sol = solicitacaoRepository.findById(solicitacaoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Solicitação de exclusão não encontrada."));

        // M4: impede decisão duplicada / inversão de estado
        if (!"PENDENTE".equals(sol.getStatus())) {
            throw new ConflitoException("Esta solicitação de exclusão já foi analisada anteriormente.");
        }

        String decisao = request.status().trim().toUpperCase();
        if (!decisao.equals("APROVADA") && !decisao.equals("REJEITADA")) {
            throw new IllegalArgumentException("Status inválido. Use APROVADA ou REJEITADA.");
        }

        String resposta = (request.respostaAdmin() != null && !request.respostaAdmin().isBlank())
                ? request.respostaAdmin().trim()
                : null;

        Long avaliacaoId = sol.getAvaliacaoId();
        sol.setStatus(decisao);
        sol.setRespostaAdmin(resposta);
        sol.setDecididoPorUsuarioId(decisor.getId());
        sol.setResolvidoEm(LocalDateTime.now());

        if (decisao.equals("APROVADA")) {
            sol.setAvaliacaoId(null);
            solicitacaoRepository.saveAndFlush(sol);
            if (avaliacaoId != null) {
                solicitacaoRepository.desvincularPorAvaliacaoId(avaliacaoId);
                if (avaliacaoRepository.existsById(avaliacaoId)) {
                    avaliacaoRepository.deleteById(avaliacaoId);
                }
            }
            notificacaoService.notificarUsuario(
                    sol.getSolicitanteUsuarioId(),
                    "STATUS",
                    "Exclusão de avaliação aprovada • " + sol.getAlvoTituloSnapshot(),
                    "O comentário de " + sol.getAvaliacaoAutorSnapshot() + " foi removido pela moderação."
                            + (resposta != null ? " Observação: " + resposta : ""),
                    sol.getTipoAlvo().equals("EMPREENDEDOR") ? "mural" : "servicos",
                    "avaliacoes",
                    sol.getAlvoId()
            );
        } else {
            solicitacaoRepository.save(sol);
            notificacaoService.notificarUsuario(
                    sol.getSolicitanteUsuarioId(),
                    "STATUS",
                    "Pedido de exclusão de avaliação rejeitado • " + sol.getAlvoTituloSnapshot(),
                    "A avaliação de " + sol.getAvaliacaoAutorSnapshot() + " foi mantida."
                            + (resposta != null ? " Motivo: " + resposta : ""),
                    sol.getTipoAlvo().equals("EMPREENDEDOR") ? "mural" : "servicos",
                    "avaliacoes",
                    sol.getAlvoId()
            );
        }

        notificacaoService.marcarLidasPorReferencia("moderacao", "avaliacoes", sol.getId());
        return SolicitacaoExclusaoAvaliacaoResponse.fromEntity(sol);
    }

    @Transactional
    public void deletar(Long id) {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));

        Avaliacao entity = avaliacaoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Avaliação não encontrada."));

        boolean donoComentario = entity.getUsuarioId() != null && entity.getUsuarioId().equals(principal.getId());
        boolean isMaster = principal.isAdmin() && usuarioRepository.findById(principal.getId())
                .map(usuarioAdminService::isAdminPrincipal)
                .orElse(false);

        if (!donoComentario && !isMaster) {
            throw new AcessoNegadoException(
                    "Apenas o autor do comentário ou o administrador principal pode excluir esta avaliação diretamente."
            );
        }

        solicitacaoRepository.desvincularPorAvaliacaoId(entity.getId());
        avaliacaoRepository.deleteById(entity.getId());
    }

    private String normalizarTipo(String tipoBruto) {
        if (tipoBruto == null) {
            throw new IllegalArgumentException("Tipo de avaliação inválido.");
        }
        String upper = tipoBruto.trim().toUpperCase();
        if (upper.equals("EMPREENDEDORES") || upper.equals("EMPREENDEDOR")) return "EMPREENDEDOR";
        if (upper.equals("SERVICOS") || upper.equals("SERVICO")) return "SERVICO";
        throw new IllegalArgumentException("Tipo de avaliação inválido. Use EMPREENDEDOR ou SERVICO.");
    }

    private AlvoInfo validarAlvoExiste(String tipo, Long alvoId) {
        if ("EMPREENDEDOR".equals(tipo)) {
            Empreendedor emp = empreendedorRepository.buscarPorIdComUsuario(alvoId)
                    .orElseThrow(() -> new RecursoNaoEncontradoException("Empreendedor não encontrado."));
            if (emp.getStatus() != StatusModeracao.APROVADO) {
                throw new RecursoNaoEncontradoException("Empreendedor não encontrado.");
            }
            Long donoId = emp.getUsuario() != null ? emp.getUsuario().getId() : null;
            return new AlvoInfo(emp.getNomeNegocio(), donoId);
        }

        Servico srv = servicoRepository.buscarPorIdComEmpreendedor(alvoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Serviço não encontrado."));
        Empreendedor emp = srv.getEmpreendedor();
        if (emp.getStatus() != StatusModeracao.APROVADO) {
            throw new RecursoNaoEncontradoException("Serviço não encontrado.");
        }
        Long donoId = emp.getUsuario() != null ? emp.getUsuario().getId() : null;
        return new AlvoInfo(srv.getTitulo(), donoId);
    }

    private record AlvoInfo(String titulo, Long donoId) {
    }
}
