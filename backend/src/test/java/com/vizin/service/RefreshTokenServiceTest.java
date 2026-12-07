package com.vizin.service;

import com.vizin.exception.CredenciaisInvalidasException;
import com.vizin.model.RefreshToken;
import com.vizin.model.Role;
import com.vizin.model.Usuario;
import com.vizin.repository.RefreshTokenRepository;
import com.vizin.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTest {

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    private RefreshTokenService service;

    @BeforeEach
    void setUp() {
        service = new RefreshTokenService(refreshTokenRepository, usuarioRepository, 604_800_000L);
    }

    @Test
    void deveEmitirTokenSalvandoApenasHashSha256() {
        Usuario usuario = criarUsuario(10L, "user@exemplo.com", 1);
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(inv -> inv.getArgument(0));

        String raw = service.emitir(usuario);

        ArgumentCaptor<RefreshToken> captor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository).save(captor.capture());

        RefreshToken salvo = captor.getValue();
        assertThat(raw).isNotBlank();
        assertThat(salvo.getUsuarioId()).isEqualTo(10L);
        assertThat(salvo.getTokenHash()).hasSize(64).isNotEqualTo(raw);
        assertThat(salvo.isRevogado()).isFalse();
        assertThat(salvo.getExpiraEm()).isAfter(LocalDateTime.now().plusDays(6));
    }

    @Test
    void deveDerrubarTodasSessoesEIncrementarTokenVersionAoDetectarReuso() {
        Usuario usuario = criarUsuario(15L, "reuso@exemplo.com", 2);
        RefreshToken tokenJaRevogado = new RefreshToken();
        tokenJaRevogado.setUsuarioId(15L);
        tokenJaRevogado.setTokenHash("hash-existente");
        tokenJaRevogado.setRevogado(true);
        tokenJaRevogado.setExpiraEm(LocalDateTime.now().plusDays(3));

        when(refreshTokenRepository.findByTokenHash(any())).thenReturn(Optional.of(tokenJaRevogado));
        when(usuarioRepository.findById(15L)).thenReturn(Optional.of(usuario));

        assertThatThrownBy(() -> service.rotacionar("token-reutilizado"))
                .isInstanceOf(CredenciaisInvalidasException.class)
                .hasMessageContaining("segurança");

        verify(refreshTokenRepository).revogarTodosPorUsuarioId(15L);
        assertThat(usuario.getTokenVersion()).isEqualTo(3);
        verify(usuarioRepository).save(usuario);
    }


    @Test
    void naoDeveEmitirNovoTokenSeRotacaoConcorrenteJaConsumiu() {
        Usuario usuario = criarUsuario(20L, "race@exemplo.com", 1);
        RefreshToken ativo = new RefreshToken();
        ReflectionTestUtils.setField(ativo, "id", 99L);
        ativo.setUsuarioId(20L);
        ativo.setTokenHash("hash-ativo");
        ativo.setRevogado(false);
        ativo.setExpiraEm(LocalDateTime.now().plusDays(3));

        when(refreshTokenRepository.findByTokenHash(any())).thenReturn(Optional.of(ativo));
        when(usuarioRepository.findById(20L)).thenReturn(Optional.of(usuario));
        when(refreshTokenRepository.revogarAtomicamenteSeAtivo(99L)).thenReturn(0);

        assertThatThrownBy(() -> service.rotacionar("token-concorrente"))
                .isInstanceOf(CredenciaisInvalidasException.class)
                .hasMessageContaining("outra requisição");
    }

    private Usuario criarUsuario(Long id, String email, int tokenVersion) {
        Usuario u = new Usuario();
        ReflectionTestUtils.setField(u, "id", id);
        u.setNome("Usuário Teste");
        u.setEmail(email);
        u.setSenhaHash("hash");
        u.setRole(Role.ROLE_USER);
        u.setAtivo(true);
        u.setTokenVersion(tokenVersion);
        return u;
    }
}
