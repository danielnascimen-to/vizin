package com.vizin.service;

import com.vizin.dto.NotificacaoResponse;
import com.vizin.exception.AcessoNegadoException;
import com.vizin.exception.CredenciaisInvalidasException;
import com.vizin.exception.RecursoNaoEncontradoException;
import com.vizin.model.Notificacao;
import com.vizin.model.Role;
import com.vizin.model.Usuario;
import com.vizin.repository.NotificacaoRepository;
import com.vizin.repository.UsuarioRepository;
import com.vizin.security.ContextoAutenticacao;
import com.vizin.security.UsuarioPrincipal;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificacaoService {

    private final NotificacaoRepository repository;
    private final UsuarioRepository usuarioRepository;
    private final ContextoAutenticacao contextoAutenticacao;

    public NotificacaoService(
            NotificacaoRepository repository,
            UsuarioRepository usuarioRepository,
            ContextoAutenticacao contextoAutenticacao
    ) {
        this.repository = repository;
        this.usuarioRepository = usuarioRepository;
        this.contextoAutenticacao = contextoAutenticacao;
    }

    @Transactional
    public void notificarUsuario(
            Long usuarioId,
            String tipo,
            String titulo,
            String descricao,
            String targetTab,
            String targetSecao,
            Long referenciaId
    ) {
        if (usuarioId == null) return;
        Notificacao n = new Notificacao();
        n.setUsuarioId(usuarioId);
        n.setParaAdmin(false);
        n.setTipo(tipo);
        n.setTitulo(limitar(titulo, 160));
        n.setDescricao(limitar(descricao, 500));
        n.setTargetTab(targetTab);
        n.setTargetSecao(targetSecao);
        n.setReferenciaId(referenciaId);
        n.setLida(false);
        repository.save(n);
    }

    @Transactional
    public void notificarAdmins(
            String tipo,
            String titulo,
            String descricao,
            String targetTab,
            String targetSecao,
            Long referenciaId
    ) {
        // Fan-out por administrador ativo (M6): cada admin gerencia sua própria caixa sem apagar alertas de colegas
        List<Usuario> admins = usuarioRepository.findByRoleAndAtivoTrue(Role.ROLE_ADMIN);
        for (Usuario admin : admins) {
            notificarUsuario(admin.getId(), tipo, titulo, descricao, targetTab, targetSecao, referenciaId);
        }
    }

    @Transactional(readOnly = true)
    public List<NotificacaoResponse> listarMinhas() {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));

        PageRequest limit = PageRequest.of(0, 40);
        return repository.listarDoUsuario(principal.getId(), limit)
                .stream()
                .map(NotificacaoResponse::fromEntity)
                .toList();
    }

    @Transactional
    public void marcarComoLida(Long id) {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));

        Notificacao notificacao = repository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Notificação não encontrada."));

        if (notificacao.getUsuarioId() == null || !notificacao.getUsuarioId().equals(principal.getId())) {
            throw new AcessoNegadoException("Você não tem permissão para alterar esta notificação.");
        }

        if (!notificacao.isLida()) {
            notificacao.setLida(true);
            repository.save(notificacao);
        }
    }

    @Transactional
    public void marcarTodasComoLidas() {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));
        repository.marcarTodasUsuarioComoLidas(principal.getId());
    }

    @Transactional
    public void limparTodas() {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));
        repository.limparDoUsuario(principal.getId());
    }

    @Transactional
    public void marcarLidasPorReferencia(String targetTab, String targetSecao, Long referenciaId) {
        if (targetTab == null || targetTab.isBlank() || referenciaId == null) {
            return;
        }
        repository.marcarLidasPorReferencia(targetTab, targetSecao, referenciaId);
    }

    private String limitar(String texto, int max) {
        if (texto == null) return "";
        String limpo = texto.trim();
        return limpo.length() <= max ? limpo : limpo.substring(0, max - 3) + "...";
    }
}
