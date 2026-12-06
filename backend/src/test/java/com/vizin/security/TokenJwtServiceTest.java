package com.vizin.security;

import com.vizin.model.Role;
import com.vizin.model.Usuario;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TokenJwtServiceTest {

    private static final String SECRET = "chave-secreta-de-teste-vizin-com-mais-de-32-chars";

    @Test
    void deveRecusarSecretCurta() {
        assertThatThrownBy(() -> new TokenJwtService("curta-demais", 900_000L))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("32 caracteres");
    }

    @Test
    void deveGerarEExtrairClaimsComRoleETokenVersion() {
        TokenJwtService service = new TokenJwtService(SECRET, 900_000L);
        Usuario usuario = new Usuario();
        ReflectionTestUtils.setField(usuario, "id", 42L);
        usuario.setNome("Daniel Nascimento");
        usuario.setEmail("daniel@vizin.org");
        usuario.setSenhaHash("hash");
        usuario.setRole(Role.ROLE_ADMIN);
        usuario.setAtivo(true);
        usuario.setTokenVersion(3);

        String jwt = service.gerarToken(new UsuarioPrincipal(usuario));
        Optional<TokenJwtService.JwtClaims> claimsOpt = service.extrairClaimsSeValido(jwt);

        assertThat(claimsOpt).isPresent();
        TokenJwtService.JwtClaims claims = claimsOpt.get();
        assertThat(claims.email()).isEqualTo("daniel@vizin.org");
        assertThat(claims.usuarioId()).isEqualTo(42L);
        assertThat(claims.role()).isEqualTo("ROLE_ADMIN");
        assertThat(claims.tokenVersion()).isEqualTo(3);
    }

    @Test
    void deveRejeitarTokenAdulteradoOuExpirado() {
        TokenJwtService service = new TokenJwtService(SECRET, 900_000L);
        assertThat(service.extrairClaimsSeValido("token.invalido.aqui")).isEmpty();

        TokenJwtService expirado = new TokenJwtService(SECRET, -1_000L);
        Usuario usuario = new Usuario();
        ReflectionTestUtils.setField(usuario, "id", 1L);
        usuario.setEmail("expirado@vizin.org");
        usuario.setRole(Role.ROLE_USER);
        usuario.setAtivo(true);

        String jwtExpirado = expirado.gerarToken(new UsuarioPrincipal(usuario));
        assertThat(service.extrairClaimsSeValido(jwtExpirado)).isEmpty();
    }
}
