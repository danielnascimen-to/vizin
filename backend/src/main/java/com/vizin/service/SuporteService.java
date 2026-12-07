package com.vizin.service;

import com.vizin.dto.SuporteRequest;
import com.vizin.dto.SuporteResponse;
import com.vizin.exception.RecursoNaoEncontradoException;
import com.vizin.model.MensagemSuporte;
import com.vizin.repository.MensagemSuporteRepository;
import com.vizin.security.ContextoAutenticacao;
import com.vizin.security.UsuarioPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SuporteService {

    private final MensagemSuporteRepository repository;
    private final ContextoAutenticacao contextoAutenticacao;
    private final NotificacaoService notificacaoService;

    public SuporteService(
            MensagemSuporteRepository repository,
            ContextoAutenticacao contextoAutenticacao,
            NotificacaoService notificacaoService
    ) {
        this.repository = repository;
        this.contextoAutenticacao = contextoAutenticacao;
        this.notificacaoService = notificacaoService;
    }

    @Transactional
    public SuporteResponse criar(SuporteRequest request) {
        MensagemSuporte msg = new MensagemSuporte();
        contextoAutenticacao.obterUsuarioLogado()
                .map(UsuarioPrincipal::getId)
                .ifPresent(msg::setUsuarioId);

        msg.setNome(request.nome().trim());
        msg.setEmail(request.email().trim().toLowerCase());
        msg.setAssunto(request.assunto().trim());
        msg.setMensagem(request.mensagem().trim());
        msg.setStatus("ABERTA");

        MensagemSuporte salva = repository.save(msg);

        String previa = salva.getMensagem().length() > 110
                ? salva.getMensagem().substring(0, 110) + "..."
                : salva.getMensagem();

        notificacaoService.notificarAdmins(
                "ALERTA",
                "Nova mensagem de suporte • " + salva.getAssunto(),
                salva.getNome() + " (" + salva.getEmail() + "): " + previa,
                "moderacao",
                "suporte",
                salva.getId()
        );

        return SuporteResponse.fromEntity(salva);
    }

    @Transactional(readOnly = true)
    public List<SuporteResponse> listarParaAdmin(String status, String busca) {
        String filtroStatus = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        String filtroBusca = (busca == null || busca.isBlank()) ? null : busca.trim();
        return repository.listarPorFiltros(filtroStatus, filtroBusca)
                .stream()
                .map(SuporteResponse::fromEntity)
                .toList();
    }

    @Transactional
    public SuporteResponse atualizarStatus(Long id, String novoStatus) {
        MensagemSuporte msg = repository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Mensagem de suporte não encontrada."));

        String statusNormalizado = (novoStatus == null || novoStatus.isBlank())
                ? "RESPONDIDA"
                : novoStatus.trim().toUpperCase();

        msg.setStatus(statusNormalizado);
        notificacaoService.marcarLidasPorReferencia("moderacao", "suporte", id);
        return SuporteResponse.fromEntity(repository.save(msg));
    }
}
