package com.vizin.service;

import com.vizin.dto.AtualizarPerfilRequest;
import com.vizin.dto.DecisaoAlteracaoEmailRequest;
import com.vizin.dto.PerfilUsuarioResponse;
import com.vizin.dto.SolicitacaoAlteracaoEmailRequest;
import com.vizin.dto.SolicitacaoAlteracaoEmailResponse;
import com.vizin.exception.ConflitoException;
import com.vizin.exception.CredenciaisInvalidasException;
import com.vizin.exception.RecursoNaoEncontradoException;
import com.vizin.model.SolicitacaoAlteracaoEmail;
import com.vizin.model.Usuario;
import com.vizin.repository.SolicitacaoAlteracaoEmailRepository;
import com.vizin.repository.RefreshTokenRepository;
import com.vizin.repository.UsuarioRepository;
import com.vizin.security.ContextoAutenticacao;
import com.vizin.security.UsuarioPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.ZoneId;
import java.util.List;

@Service
public class PerfilUsuarioService {

    private static final int IDADE_MINIMA = 18;
    private static final ZoneId ZONA_BRASIL = ZoneId.of("America/Sao_Paulo");

    private final UsuarioRepository usuarioRepository;
    private final SolicitacaoAlteracaoEmailRepository solicitacaoRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final ContextoAutenticacao contextoAutenticacao;
    private final NotificacaoService notificacaoService;

    public PerfilUsuarioService(
            UsuarioRepository usuarioRepository,
            SolicitacaoAlteracaoEmailRepository solicitacaoRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            ContextoAutenticacao contextoAutenticacao,
            NotificacaoService notificacaoService
    ) {
        this.usuarioRepository = usuarioRepository;
        this.solicitacaoRepository = solicitacaoRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.contextoAutenticacao = contextoAutenticacao;
        this.notificacaoService = notificacaoService;
    }

    @Transactional(readOnly = true)
    public PerfilUsuarioResponse obterMeuPerfil() {
        Usuario usuario = obterUsuarioAutenticado();
        SolicitacaoAlteracaoEmailResponse pendente = solicitacaoRepository
                .findFirstByUsuarioIdAndStatusOrderByCriadoEmDesc(usuario.getId(), "PENDENTE")
                .map(SolicitacaoAlteracaoEmailResponse::fromEntity)
                .orElse(null);

        return PerfilUsuarioResponse.fromEntity(usuario, pendente);
    }

    @Transactional
    public PerfilUsuarioResponse atualizarMeuPerfil(AtualizarPerfilRequest request) {
        Usuario usuario = obterUsuarioAutenticado();
        validarMaioridade(request.dataNascimento());

        usuario.setNome(request.nome().trim());
        usuario.setDataNascimento(request.dataNascimento());

        boolean querAlterarSenha = request.novaSenha() != null && !request.novaSenha().isBlank();
        if (querAlterarSenha) {
            if (request.senhaAtual() == null || request.senhaAtual().isBlank()) {
                throw new IllegalArgumentException("Informe sua senha atual para definir uma nova senha.");
            }
            if (!passwordEncoder.matches(request.senhaAtual(), usuario.getSenhaHash())) {
                throw new CredenciaisInvalidasException("A senha atual informada está incorreta.");
            }
            String novaSenha = request.novaSenha().trim();
            if (novaSenha.length() < 6) {
                throw new IllegalArgumentException("A nova senha deve ter pelo menos 6 caracteres.");
            }
            usuario.setSenhaHash(passwordEncoder.encode(novaSenha));
            refreshTokenRepository.revogarTodosPorUsuarioId(usuario.getId());
        }

        Usuario salvo = usuarioRepository.save(usuario);
        SolicitacaoAlteracaoEmailResponse pendente = solicitacaoRepository
                .findFirstByUsuarioIdAndStatusOrderByCriadoEmDesc(salvo.getId(), "PENDENTE")
                .map(SolicitacaoAlteracaoEmailResponse::fromEntity)
                .orElse(null);

        return PerfilUsuarioResponse.fromEntity(salvo, pendente);
    }

    @Transactional(readOnly = true)
    public List<SolicitacaoAlteracaoEmailResponse> listarMinhasSolicitacoesEmail() {
        Usuario usuario = obterUsuarioAutenticado();
        return solicitacaoRepository.findByUsuarioIdOrderByCriadoEmDescIdDesc(usuario.getId())
                .stream()
                .map(SolicitacaoAlteracaoEmailResponse::fromEntity)
                .toList();
    }

    @Transactional
    public SolicitacaoAlteracaoEmailResponse solicitarAlteracaoEmail(SolicitacaoAlteracaoEmailRequest request) {
        Usuario usuario = obterUsuarioAutenticado();
        String novoEmail = request.novoEmail().trim().toLowerCase();

        if (novoEmail.equalsIgnoreCase(usuario.getEmail())) {
            throw new IllegalArgumentException("O novo e-mail deve ser diferente do seu e-mail atual.");
        }
        if (usuarioRepository.existsByEmailIgnoreCase(novoEmail)) {
            throw new ConflitoException("Já existe outra conta cadastrada com este e-mail.");
        }
        if (solicitacaoRepository.existsByUsuarioIdAndStatus(usuario.getId(), "PENDENTE")) {
            throw new ConflitoException("Você já possui uma solicitação de alteração de e-mail em análise.");
        }
        if (solicitacaoRepository.existsByNovoEmailIgnoreCaseAndStatus(novoEmail, "PENDENTE")) {
            throw new ConflitoException("Já existe uma solicitação pendente para este endereço de e-mail.");
        }

        SolicitacaoAlteracaoEmail sol = new SolicitacaoAlteracaoEmail();
        sol.setUsuarioId(usuario.getId());
        sol.setUsuarioNomeSnapshot(usuario.getNome());
        sol.setEmailAtual(usuario.getEmail());
        sol.setNovoEmail(novoEmail);
        sol.setMotivo(request.motivo() != null && !request.motivo().isBlank() ? request.motivo().trim() : null);
        sol.setStatus("PENDENTE");

        SolicitacaoAlteracaoEmail salva = solicitacaoRepository.save(sol);

        notificacaoService.notificarAdmins(
                "ALERTA",
                "Solicitação de troca de e-mail • " + usuario.getNome(),
                usuario.getEmail() + " → " + novoEmail
                        + (salva.getMotivo() != null ? " (Motivo: " + salva.getMotivo() + ")" : ""),
                "usuarios",
                "emails",
                salva.getId()
        );

        return SolicitacaoAlteracaoEmailResponse.fromEntity(salva);
    }

    @Transactional(readOnly = true)
    public List<SolicitacaoAlteracaoEmailResponse> listarSolicitacoesAdmin(String status, String busca) {
        String filtroStatus = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        String filtroBusca = (busca == null || busca.isBlank()) ? null : busca.trim();
        return solicitacaoRepository.listarParaAdmin(filtroStatus, filtroBusca)
                .stream()
                .map(SolicitacaoAlteracaoEmailResponse::fromEntity)
                .toList();
    }

    @Transactional
    public SolicitacaoAlteracaoEmailResponse decidirSolicitacaoAdmin(
            Long solicitacaoId,
            DecisaoAlteracaoEmailRequest request
    ) {
        SolicitacaoAlteracaoEmail sol = solicitacaoRepository.findById(solicitacaoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Solicitação de alteração de e-mail não encontrada."));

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

        if ("APROVADA".equals(decisao)) {
            if (usuarioRepository.existsByEmailIgnoreCase(sol.getNovoEmail())) {
                throw new ConflitoException("O novo e-mail solicitado já está sendo utilizado por outra conta.");
            }
            Usuario usuario = usuarioRepository.findById(sol.getUsuarioId())
                    .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário da solicitação não encontrado."));

            usuario.setEmail(sol.getNovoEmail());
            usuario.incrementarTokenVersion();
            usuarioRepository.save(usuario);
            refreshTokenRepository.revogarTodosPorUsuarioId(usuario.getId());
        }

        sol.setStatus(decisao);
        sol.setRespostaAdmin(resposta);
        sol.setResolvidoEm(LocalDateTime.now());
        SolicitacaoAlteracaoEmail salva = solicitacaoRepository.save(sol);

        if ("APROVADA".equals(decisao)) {
            notificacaoService.notificarUsuario(
                    sol.getUsuarioId(),
                    "STATUS",
                    "Alteração de e-mail aprovada",
                    "Seu e-mail foi alterado para " + sol.getNovoEmail()
                            + ". Utilize o novo e-mail no próximo login."
                            + (resposta != null ? " Observação: " + resposta : ""),
                    "perfil",
                    null,
                    sol.getId()
            );
        } else {
            notificacaoService.notificarUsuario(
                    sol.getUsuarioId(),
                    "STATUS",
                    "Alteração de e-mail rejeitada",
                    "O pedido para alterar o e-mail para " + sol.getNovoEmail() + " não foi aprovado."
                            + (resposta != null ? " Motivo: " + resposta : ""),
                    "perfil",
                    null,
                    sol.getId()
            );
        }

        return SolicitacaoAlteracaoEmailResponse.fromEntity(salva);
    }

    private Usuario obterUsuarioAutenticado() {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));
        return usuarioRepository.findById(principal.getId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado."));
    }

    private void validarMaioridade(LocalDate dataNascimento) {
        LocalDate hoje = LocalDate.now(ZONA_BRASIL);
        int idade = Period.between(dataNascimento, hoje).getYears();
        if (idade < IDADE_MINIMA) {
            throw new IllegalArgumentException("A data de nascimento deve corresponder a maiores de 18 anos.");
        }
    }
}
