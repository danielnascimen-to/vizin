package com.vizin.service;

import com.vizin.dto.AuthResponse;
import com.vizin.dto.LoginRequest;
import com.vizin.dto.LogoutRequest;
import com.vizin.dto.RefreshTokenRequest;
import com.vizin.dto.RegisterRequest;
import com.vizin.dto.UsuarioResponse;
import com.vizin.exception.ConflitoException;
import com.vizin.exception.CredenciaisInvalidasException;
import com.vizin.exception.RecursoNaoEncontradoException;
import com.vizin.model.Role;
import com.vizin.model.Usuario;
import com.vizin.repository.UsuarioRepository;
import com.vizin.security.ContextoAutenticacao;
import com.vizin.security.TokenJwtService;
import com.vizin.security.UsuarioPrincipal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneId;

@Service
public class AuthService {

    private static final int IDADE_MINIMA = 18;
    private static final ZoneId ZONA_BRASIL = ZoneId.of("America/Sao_Paulo");

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenJwtService tokenJwtService;
    private final RefreshTokenService refreshTokenService;
    private final ContextoAutenticacao contextoAutenticacao;

    @Value("${app.admin.email:}")
    private String adminPrincipalEmail;

    public AuthService(
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder,
            TokenJwtService tokenJwtService,
            RefreshTokenService refreshTokenService,
            ContextoAutenticacao contextoAutenticacao
    ) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenJwtService = tokenJwtService;
        this.refreshTokenService = refreshTokenService;
        this.contextoAutenticacao = contextoAutenticacao;
    }

    @Transactional
    public AuthResponse registrar(RegisterRequest request) {
        validarMaioridade(request.dataNascimento());

        String email = request.email().trim().toLowerCase();
        if (usuarioRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflitoException("Já existe uma conta cadastrada com este e-mail.");
        }

        Usuario usuario = new Usuario();
        usuario.setNome(request.nome().trim());
        usuario.setEmail(email);
        usuario.setSenhaHash(passwordEncoder.encode(request.senha()));
        usuario.setDataNascimento(request.dataNascimento());
        usuario.setRole(Role.ROLE_USER);
        usuario.setAtivo(true);
        usuario.setTokenVersion(1);

        Usuario salvo = usuarioRepository.save(usuario);
        return gerarRespostaAutenticada(salvo, refreshTokenService.emitir(salvo));
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();

        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(email)
                .filter(Usuario::isAtivo)
                .filter(u -> passwordEncoder.matches(request.senha(), u.getSenhaHash()))
                .orElseThrow(() -> new CredenciaisInvalidasException("E-mail ou senha inválidos."));

        return gerarRespostaAutenticada(usuario, refreshTokenService.emitir(usuario));
    }

    @Transactional(noRollbackFor = CredenciaisInvalidasException.class)
    public AuthResponse refresh(RefreshTokenRequest request) {
        RefreshTokenService.RotacaoResultado rotacao = refreshTokenService.rotacionar(request.refreshToken());
        return gerarRespostaAutenticada(rotacao.usuario(), rotacao.novoRefreshToken());
    }

    @Transactional
    public void logout(LogoutRequest request) {
        if (request != null && request.refreshToken() != null && !request.refreshToken().isBlank()) {
            refreshTokenService.revogarToken(request.refreshToken());
        }
    }

    @Transactional(readOnly = true)
    public UsuarioResponse me() {
        UsuarioPrincipal principal = contextoAutenticacao.obterUsuarioLogado()
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuário não autenticado."));

        Usuario usuario = usuarioRepository.findById(principal.getId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado."));

        return UsuarioResponse.fromEntity(usuario, isAdminPrincipal(usuario));
    }

    private AuthResponse gerarRespostaAutenticada(Usuario usuario, String refreshToken) {
        UsuarioPrincipal principal = new UsuarioPrincipal(usuario);
        String accessToken = tokenJwtService.gerarToken(principal);

        return AuthResponse.bearer(
                accessToken,
                tokenJwtService.getExpirationMs(),
                refreshToken,
                refreshTokenService.getRefreshExpirationMs(),
                UsuarioResponse.fromEntity(usuario, isAdminPrincipal(usuario))
        );
    }

    private boolean isAdminPrincipal(Usuario u) {
        if (u == null || u.getEmail() == null) return false;
        if (adminPrincipalEmail == null || adminPrincipalEmail.isBlank()) return false;
        return u.getEmail().trim().equalsIgnoreCase(adminPrincipalEmail.trim());
    }

    private void validarMaioridade(LocalDate dataNascimento) {
        LocalDate hoje = LocalDate.now(ZONA_BRASIL);
        int idade = Period.between(dataNascimento, hoje).getYears();
        if (idade < IDADE_MINIMA) {
            throw new IllegalArgumentException("O cadastro é permitido apenas para maiores de 18 anos.");
        }
    }
}
