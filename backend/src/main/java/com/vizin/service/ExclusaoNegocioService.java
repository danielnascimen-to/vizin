package com.vizin.service;

import com.vizin.dto.DecisaoExclusaoNegocioRequest;
import com.vizin.dto.SolicitacaoExclusaoNegocioRequest;
import com.vizin.dto.SolicitacaoExclusaoNegocioResponse;
import com.vizin.exception.AcessoNegadoException;
import com.vizin.exception.ConflitoException;
import com.vizin.exception.CredenciaisInvalidasException;
import com.vizin.exception.RecursoNaoEncontradoException;
import com.vizin.model.Empreendedor;
import com.vizin.model.SolicitacaoExclusaoNegocio;
import com.vizin.model.Usuario;
import com.vizin.repository.EmpreendedorRepository;
import com.vizin.repository.SolicitacaoExclusaoNegocioRepository;
import com.vizin.repository.UsuarioRepository;
import com.vizin.security.ContextoAutenticacao;
import com.vizin.security.UsuarioPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ExclusaoNegocioService {

    private final SolicitacaoExclusaoNegocioRepository solicitacaoRepository;
    private final EmpreendedorRepository empreendedorRepository;
    private final UsuarioRepository usuarioRepository;
    private final ContextoAutenticacao contextoAutenticacao;
    private final NotificacaoService notificacaoService;

    public ExclusaoNegocioService(
            SolicitacaoExclusaoNegocioRepository solicitacaoRepository,
            EmpreendedorRepository empreendedorRepository,
            UsuarioRepository usuarioRepository,
            ContextoAutenticacao contextoAutenticacao,
            NotificacaoService notificacaoService
    ) {
        this.solicitacaoRepository = solicitacaoRepository;
        this.empreendedorRepository = empreendedorRepository;
        this.usuarioRepository = usuarioRepository;
        this.contextoAutenticacao = contextoAutenticacao;
        this.notificacaoService = notificacaoService;
    }

    @Transactional
    public SolicitacaoExclusaoNegocioResponse solicitar(
            Long empreendedorId,
            SolicitacaoExclusaoNegocioRequest request
    ) {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));

        Empreendedor emp = empreendedorRepository.buscarPorIdComUsuario(empreendedorId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Negócio não encontrado."));

        Long donoId = emp.getUsuario() != null ? emp.getUsuario().getId() : null;
        if (donoId == null || !donoId.equals(principal.getId())) {
            throw new AcessoNegadoException("Somente o responsável por este negócio pode solicitar a exclusão.");
        }

        if (solicitacaoRepository.existsByEmpreendedorIdAndStatus(empreendedorId, "PENDENTE")) {
            throw new ConflitoException("Já existe uma solicitação de exclusão em análise para este negócio.");
        }

        Usuario solicitante = usuarioRepository.findById(principal.getId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado."));

        SolicitacaoExclusaoNegocio sol = new SolicitacaoExclusaoNegocio();
        sol.setEmpreendedorId(emp.getId());
        sol.setNomeNegocioSnapshot(emp.getNomeNegocio());
        sol.setRamoAtuacaoSnapshot(emp.getRamoAtuacao());
        sol.setSolicitanteUsuarioId(solicitante.getId());
        sol.setSolicitanteNome(solicitante.getNome());
        sol.setMotivo(request.motivo().trim());
        sol.setStatus("PENDENTE");

        SolicitacaoExclusaoNegocio salva = solicitacaoRepository.save(sol);

        notificacaoService.notificarAdmins(
                "ALERTA",
                "Pedido de exclusão de negócio • " + emp.getNomeNegocio(),
                solicitante.getNome() + " solicitou excluir o negócio \"" + emp.getNomeNegocio()
                        + "\". Motivo: " + salva.getMotivo(),
                "moderacao",
                "exclusoes_negocio",
                salva.getId()
        );

        return SolicitacaoExclusaoNegocioResponse.fromEntity(salva);
    }

    @Transactional(readOnly = true)
    public List<SolicitacaoExclusaoNegocioResponse> listarMinhas() {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));

        return solicitacaoRepository.findBySolicitanteUsuarioIdOrderByCriadoEmDescIdDesc(principal.getId())
                .stream()
                .map(SolicitacaoExclusaoNegocioResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SolicitacaoExclusaoNegocioResponse> listarParaAdmin(String status, String busca) {
        String filtroStatus = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        String filtroBusca = (busca == null || busca.isBlank()) ? null : busca.trim();
        return solicitacaoRepository.listarParaAdmin(filtroStatus, filtroBusca)
                .stream()
                .map(SolicitacaoExclusaoNegocioResponse::fromEntity)
                .toList();
    }

    @Transactional
    public SolicitacaoExclusaoNegocioResponse decidirAdmin(
            Long solicitacaoId,
            DecisaoExclusaoNegocioRequest request
    ) {
        SolicitacaoExclusaoNegocio sol = solicitacaoRepository.findById(solicitacaoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Solicitação de exclusão não encontrada."));

        if (!"PENDENTE".equals(sol.getStatus())) {
            throw new ConflitoException("Esta solicitação já foi analisada anteriormente.");
        }

        String decisao = request.status().trim().toUpperCase();
        if (!decisao.equals("APROVADA") && !decisao.equals("REJEITADA")) {
            throw new IllegalArgumentException("Status inválido. Use APROVADA ou REJEITADA.");
        }

        String resposta = (request.respostaAdmin() != null && !request.respostaAdmin().isBlank())
                ? request.respostaAdmin().trim()
                : null;

        Long empId = sol.getEmpreendedorId();
        sol.setStatus(decisao);
        sol.setRespostaAdmin(resposta);
        contextoAutenticacao.obterUsuarioLogado().ifPresent(p -> sol.setDecididoPorUsuarioId(p.getId()));
        sol.setResolvidoEm(LocalDateTime.now());

        if ("APROVADA".equals(decisao)) {
            sol.setEmpreendedorId(null);
            solicitacaoRepository.saveAndFlush(sol);
            if (empId != null) {
                solicitacaoRepository.desvincularPorEmpreendedorId(empId);
                if (empreendedorRepository.existsById(empId)) {
                    empreendedorRepository.deleteById(empId);
                }
            }
            notificacaoService.notificarUsuario(
                    sol.getSolicitanteUsuarioId(),
                    "STATUS",
                    "Exclusão de negócio aprovada • " + sol.getNomeNegocioSnapshot(),
                    "O negócio \"" + sol.getNomeNegocioSnapshot() + "\" foi removido da plataforma conforme solicitado."
                            + (resposta != null ? " Observação: " + resposta : ""),
                    "meus",
                    null,
                    sol.getId()
            );
        } else {
            solicitacaoRepository.save(sol);
            notificacaoService.notificarUsuario(
                    sol.getSolicitanteUsuarioId(),
                    "STATUS",
                    "Pedido de exclusão de negócio rejeitado • " + sol.getNomeNegocioSnapshot(),
                    "O negócio \"" + sol.getNomeNegocioSnapshot() + "\" foi mantido."
                            + (resposta != null ? " Motivo: " + resposta : ""),
                    "meus",
                    null,
                    sol.getId()
            );
        }

        notificacaoService.marcarLidasPorReferencia("moderacao", "exclusoes_negocio", solicitacaoId);
        return SolicitacaoExclusaoNegocioResponse.fromEntity(sol);
    }
}
