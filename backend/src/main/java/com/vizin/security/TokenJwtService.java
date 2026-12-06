package com.vizin.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Optional;

@Service
public class TokenJwtService {

    public record JwtClaims(String email, Long usuarioId, Integer tokenVersion, String role) {
    }

    private final SecretKey chaveAssinatura;
    private final long expirationMs;

    public TokenJwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms:900000}") long expirationMs
    ) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("JWT_SECRET deve ter no mínimo 32 caracteres.");
        }
        this.chaveAssinatura = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    public String gerarToken(UsuarioPrincipal principal) {
        Date agora = new Date();
        Date expiracao = new Date(agora.getTime() + expirationMs);

        return Jwts.builder()
                .subject(principal.getEmail())
                .claim("uid", principal.getId())
                .claim("role", principal.getRole().name())
                .claim("ver", principal.getTokenVersion())
                .issuedAt(agora)
                .expiration(expiracao)
                .signWith(chaveAssinatura, Jwts.SIG.HS256)
                .compact();
    }

    public Optional<JwtClaims> extrairClaimsSeValido(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(chaveAssinatura)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            String email = claims.getSubject();
            if (email == null || email.isBlank()) {
                return Optional.empty();
            }

            Number uidNum = claims.get("uid", Number.class);
            Number verNum = claims.get("ver", Number.class);
            String role = claims.get("role", String.class);

            return Optional.of(new JwtClaims(
                    email,
                    uidNum != null ? uidNum.longValue() : null,
                    verNum != null ? verNum.intValue() : null,
                    role
            ));
        } catch (JwtException | IllegalArgumentException ex) {
            return Optional.empty();
        }
    }

    public Optional<String> extrairEmailSeValido(String token) {
        return extrairClaimsSeValido(token).map(JwtClaims::email);
    }

    public long getExpirationMs() {
        return expirationMs;
    }
}
