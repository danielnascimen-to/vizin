package com.vizin.service;

import com.vizin.dto.DenunciaServicoRequest;
import com.vizin.dto.DenunciaServicoResponse;
import com.vizin.exception.ConflitoException;
import com.vizin.exception.CredenciaisInvalidasException;
import com.vizin.exception.RecursoNaoEncontradoException;
import com.vizin.model.DenunciaServico;
import com.vizin.model.Servico;
import com.vizin.model.Usuario;
import com.vizin.repository.DenunciaServicoRepository;
import com.vizin.repository.ServicoRepository;
import com.vizin.repository.UsuarioRepository;
import com.vizin.security.ContextoAutenticacao;
import com.vizin.security.UsuarioPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DenunciaServicoService {

    private final DenunciaServicoRepository denunciaRepository;
    private final ServicoRepository servicoRepository;
    private final UsuarioRepository usuarioRepository;
    private final ContextoAutenticacao contextoAutenticacao;
    private final NotificacaoService notificacaoService;

    public DenunciaServicoService(
            DenunciaServicoRepository denunciaRepository,
            ServicoRepository servicoRepository,
            UsuarioRepository usuarioRepository,
            ContextoAutenticacao contextoAutenticacao,
            NotificacaoService notificacaoService
    ) {
        this.denunciaRepository = denunciaRepository;
        this.servicoRepository = servicoRepository;
        this.usuarioRepository = usuarioRepository;
        this.contextoAutenticacao = contextoAutenticacao;
        this.notificacaoService = notificacaoService;
    }

    @Transactional
    public DenunciaServicoResponse criar(Long servicoId, DenunciaServicoRequest request) {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Faça login para denunciar uma postagem."));

        Servico servico = servicoRepository.buscarPorIdComEmpreendedor(servicoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Serviço não encontrado."));

        if (denunciaRepository.existsByServicoIdAndUsuarioIdAndStatus(servicoId, principal.getId(), "ABERTA")) {
            throw new ConflitoException("Você já enviou uma denúncia em aberto para este serviço.");
        }

        Usuario usuario = usuarioRepository.findById(principal.getId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado."));

        DenunciaServico denuncia = new DenunciaServico();
        denuncia.setServico(servico);
        denuncia.setServicoTituloSnapshot(servico.getTitulo());
        denuncia.setServicoCategoriaSnapshot(servico.getCategoria());
        denuncia.setNomeNegocioSnapshot(servico.getEmpreendedor().getNomeNegocio());
        denuncia.setEmpreendedorIdSnapshot(servico.getEmpreendedor().getId());
        denuncia.setUsuario(usuario);
        denuncia.setMotivo(request.motivo().trim());
        denuncia.setDetalhes(
                request.detalhes() != null && !request.detalhes().isBlank()
                        ? request.detalhes().trim()
                        : null
        );
        denuncia.setStatus("ABERTA");

        DenunciaServico salva = denunciaRepository.save(denuncia);
        notificacaoService.notificarAdmins(
                "ALERTA",
                "Nova denúncia de serviço",
                "\"" + servico.getTitulo() + "\" (" + servico.getEmpreendedor().getNomeNegocio() + ") • Motivo: " + salva.getMotivo(),
                "moderacao",
                "denuncias",
                salva.getId()
        );
        return DenunciaServicoResponse.fromEntity(salva);
    }

    @Transactional(readOnly = true)
    public List<DenunciaServicoResponse> listarParaAdmin(String status, String busca) {
        String filtroStatus = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        String filtroBusca = (busca == null || busca.isBlank()) ? null : busca.trim();
        return denunciaRepository.listarComDetalhes(filtroStatus, filtroBusca)
                .stream()
                .map(DenunciaServicoResponse::fromEntity)
                .toList();
    }

    @Transactional
    public DenunciaServicoResponse atualizarStatus(Long id, String novoStatus) {
        DenunciaServico denuncia = denunciaRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Denúncia não encontrada."));

        String statusNormalizado = (novoStatus == null || novoStatus.isBlank())
                ? "DESCARTADA"
                : novoStatus.trim().toUpperCase();

        denuncia.setStatus(statusNormalizado);
        DenunciaServico salva = denunciaRepository.save(denuncia);
        notificacaoService.marcarLidasPorReferencia("moderacao", "denuncias", id);
        return DenunciaServicoResponse.fromEntity(salva);
    }
}
