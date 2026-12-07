package com.vizin.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final TokenJwtService tokenJwtService;
    private final UsuarioDetailsService usuarioDetailsService;

    public JwtAuthenticationFilter(
            TokenJwtService tokenJwtService,
            UsuarioDetailsService usuarioDetailsService
    ) {
        this.tokenJwtService = tokenJwtService;
        this.usuarioDetailsService = usuarioDetailsService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);

        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7).trim();
            if (!token.isEmpty() && SecurityContextHolder.getContext().getAuthentication() == null) {
                tokenJwtService.extrairClaimsSeValido(token).ifPresent(claims -> {
                    try {
                        UserDetails userDetails = usuarioDetailsService.loadUserByUsername(claims.email());
                        if (!userDetails.isEnabled()) {
                            SecurityContextHolder.clearContext();
                            return;
                        }

                        if (userDetails instanceof UsuarioPrincipal principal) {
                            boolean uidValido = claims.usuarioId() != null
                                    && claims.usuarioId().equals(principal.getId());
                            boolean versaoValida = claims.tokenVersion() != null
                                    && claims.tokenVersion().equals(principal.getTokenVersion());
                            boolean roleValida = claims.role() != null
                                    && claims.role().equals(principal.getRole().name());

                            if (!uidValido || !versaoValida || !roleValida) {
                                SecurityContextHolder.clearContext();
                                return;
                            }
                        }

                        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                                userDetails,
                                null,
                                userDetails.getAuthorities()
                        );
                        auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                        SecurityContextHolder.getContext().setAuthentication(auth);
                    } catch (UsernameNotFoundException ignored) {
                        SecurityContextHolder.clearContext();
                    }
                });
            }
        }

        filterChain.doFilter(request, response);
    }
}
