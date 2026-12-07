package com.vizin.service;

import com.vizin.dto.AlterarRoleUsuarioRequest;
import com.vizin.exception.AcessoNegadoException;
import com.vizin.model.Role;
import com.vizin.model.Usuario;
import com.vizin.repository.RefreshTokenRepository;
import com.vizin.repository.UsuarioRepository;
import com.vizin.security.ContextoAutenticacao;
import com.vizin.security.UsuarioPrincipal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UsuarioAdminServiceTest {

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    private UsuarioPrincipal usuarioLogado;
    private UsuarioAdminService service;

    @BeforeEach
    void setUp() {
        ContextoAutenticacao contextoAutenticacao = new ContextoAutenticacao() {
            @Override
            public Optional<UsuarioPrincipal> obterUsuarioLogado() {
                return Optional.ofNullable(usuarioLogado);
            }
        };

        service = new UsuarioAdminService(usuarioRepository, refreshTokenRepository, contextoAutenticacao);
    }

    @Test
    void naoDevePermitirAdminComumPromoverOuRebaixarContas() {
        Usuario adminComum = criarUsuario(2L, "sec@vizin.org", Role.ROLE_ADMIN, 1, false);
        usuarioLogado = new UsuarioPrincipal(adminComum);
        when(usuarioRepository.findById(2L)).thenReturn(Optional.of(adminComum));

        assertThatThrownBy(() -> service.alterarRole(1L, new AlterarRoleUsuarioRequest(Role.ROLE_USER)))
                .isInstanceOf(AcessoNegadoException.class)
                .hasMessageContaining("administrador principal");

        assertThatThrownBy(() -> service.alterarRole(4L, new AlterarRoleUsuarioRequest(Role.ROLE_ADMIN)))
                .isInstanceOf(AcessoNegadoException.class)
                .hasMessageContaining("administrador principal");
    }

    @Test
    void naoDevePromoverEmailForaDoDominioVizin() {
        Usuario master = criarUsuario(1L, "master@vizin.org", Role.ROLE_ADMIN, 1, true);
        Usuario comum = criarUsuario(3L, "cliente@gmail.com", Role.ROLE_USER, 1, false);

        usuarioLogado = new UsuarioPrincipal(master);
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(master));
        when(usuarioRepository.findById(3L)).thenReturn(Optional.of(comum));

        assertThatThrownBy(() -> service.alterarRole(3L, new AlterarRoleUsuarioRequest(Role.ROLE_ADMIN)))
                .isInstanceOf(AcessoNegadoException.class);
    }

    @Test
    void deveIncrementarTokenVersionERevogarRefreshTokensAoPromover() {
        Usuario master = criarUsuario(1L, "master@vizin.org", Role.ROLE_ADMIN, 1, true);
        Usuario elegivel = criarUsuario(4L, "moderador@vizin.org", Role.ROLE_USER, 1, false);

        usuarioLogado = new UsuarioPrincipal(master);
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(master));
        when(usuarioRepository.findById(4L)).thenReturn(Optional.of(elegivel));
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(inv -> inv.getArgument(0));

        var resposta = service.alterarRole(4L, new AlterarRoleUsuarioRequest(Role.ROLE_ADMIN));

        assertThat(resposta.role()).isEqualTo(Role.ROLE_ADMIN);
        assertThat(elegivel.getTokenVersion()).isEqualTo(2);
        verify(refreshTokenRepository).revogarTodosPorUsuarioId(4L);
    }

    private Usuario criarUsuario(Long id, String email, Role role, int version, boolean adminPrincipal) {
        Usuario u = new Usuario();
        ReflectionTestUtils.setField(u, "id", id);
        u.setNome("Conta " + id);
        u.setEmail(email);
        u.setSenhaHash("hash");
        u.setRole(role);
        u.setAdminPrincipal(adminPrincipal);
        u.setAtivo(true);
        u.setTokenVersion(version);
        return u;
    }
}
