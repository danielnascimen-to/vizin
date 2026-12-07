package com.vizin.service;

import com.vizin.exception.CredenciaisInvalidasException;
import com.vizin.model.RefreshToken;
import com.vizin.model.Usuario;
import com.vizin.repository.RefreshTokenRepository;
import com.vizin.repository.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class RefreshTokenService {

    private static final Logger log = LoggerFactory.getLogger(RefreshTokenService.class);

    public record RotacaoResultado(Usuario usuario, String novoRefreshToken) {
    }

    private final RefreshTokenRepository refreshTokenRepository;
    private final UsuarioRepository usuarioRepository;
    private final long refreshExpirationMs;
    private final SecureRandom secureRandom = new SecureRandom();

    public RefreshTokenService(
            RefreshTokenRepository refreshTokenRepository,
            UsuarioRepository usuarioRepository,
            @Value("${app.jwt.refresh-expiration-ms:604800000}") long refreshExpirationMs
    ) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.usuarioRepository = usuarioRepository;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    @Transactional
    public String emitir(Usuario usuario) {
        String rawToken = gerarTokenAleatorio();
        RefreshToken entity = new RefreshToken();
        entity.setUsuarioId(usuario.getId());
        entity.setTokenHash(sha256Hex(rawToken));
        entity.setExpiraEm(LocalDateTime.now().plus(Duration.ofMillis(refreshExpirationMs)));
        entity.setRevogado(false);
        refreshTokenRepository.save(entity);
        return rawToken;
    }

    @Transactional(noRollbackFor = CredenciaisInvalidasException.class)
    public RotacaoResultado rotacionar(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new CredenciaisInvalidasException("Refresh token inválido.");
        }

        String hash = sha256Hex(rawToken.trim());
        RefreshToken atual = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new CredenciaisInvalidasException("Sessão expirada ou revogada. Faça login novamente."));

        if (atual.isRevogado()) {
            // Reuso de refresh token já revogado: derruba todas as sessões do usuário por segurança
            refreshTokenRepository.revogarTodosPorUsuarioId(atual.getUsuarioId());
            usuarioRepository.findById(atual.getUsuarioId()).ifPresent(u -> {
                u.incrementarTokenVersion();
                usuarioRepository.save(u);
            });
            throw new CredenciaisInvalidasException("Sessão revogada por segurança. Faça login novamente.");
        }

        if (atual.getExpiraEm().isBefore(LocalDateTime.now())) {
            refreshTokenRepository.revogarAtomicamenteSeAtivo(atual.getId());
            throw new CredenciaisInvalidasException("Sessão expirada. Faça login novamente.");
        }

        Usuario usuario = usuarioRepository.findById(atual.getUsuarioId())
                .filter(Usuario::isAtivo)
                .orElseThrow(() -> new CredenciaisInvalidasException("Conta inativa ou removida."));

        // M15: revogação condicional atômica evita emitir dois tokens em chamadas concorrentes
        int atualizados = refreshTokenRepository.revogarAtomicamenteSeAtivo(atual.getId());
        if (atualizados == 0) {
            throw new CredenciaisInvalidasException("Sessão já renovada em outra requisição. Tente novamente.");
        }

        String novoRefreshToken = emitir(usuario);
        return new RotacaoResultado(usuario, novoRefreshToken);
    }

    @Transactional
    public void revogarToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return;
        }
        refreshTokenRepository.findByTokenHash(sha256Hex(rawToken.trim())).ifPresent(token -> {
            if (!token.isRevogado()) {
                refreshTokenRepository.revogarAtomicamenteSeAtivo(token.getId());
            }
        });
    }

    @Transactional
    public void revogarTodasSessoesDoUsuario(Long usuarioId) {
        if (usuarioId != null) {
            refreshTokenRepository.revogarTodosPorUsuarioId(usuarioId);
        }
    }

    @Scheduled(cron = "0 0 4 * * *")
    @Transactional
    public void limparTokensAntigos() {
        LocalDateTime agora = LocalDateTime.now();
        // Mantém tokens revogados por 24h para preservação da janela de detecção de reuso
        int removidos = refreshTokenRepository.limparExpiradosOuRevogadosAntigos(agora, agora.minusHours(24));
        if (removidos > 0) {
            log.info("Limpeza agendada removeu {} refresh tokens expirados/revogados antigos.", removidos);
        }
    }

    public long getRefreshExpirationMs() {
        return refreshExpirationMs;
    }

    private String gerarTokenAleatorio() {
        byte[] bytes = new byte[48];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String sha256Hex(String valor) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(valor.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível na JVM.", e);
        }
    }
}
