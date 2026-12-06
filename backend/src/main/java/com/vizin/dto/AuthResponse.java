package com.vizin.dto;

public record AuthResponse(
        String tokenType,
        String accessToken,
        long expiresInSeconds,
        String refreshToken,
        long refreshExpiresInSeconds,
        UsuarioResponse usuario
) {
    public static AuthResponse bearer(String token, long expirationMs, UsuarioResponse usuario) {
        return new AuthResponse("Bearer", token, expirationMs / 1000L, null, 0L, usuario);
    }

    public static AuthResponse bearer(
            String token,
            long expirationMs,
            String refreshToken,
            long refreshExpirationMs,
            UsuarioResponse usuario
    ) {
        return new AuthResponse(
                "Bearer",
                token,
                expirationMs / 1000L,
                refreshToken,
                refreshExpirationMs / 1000L,
                usuario
        );
    }
}
