package com.vizin.dto;

import com.vizin.model.Role;
import com.vizin.model.Usuario;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record UsuarioResponse(
        Long id,
        String nome,
        String email,
        LocalDate dataNascimento,
        Role role,
        LocalDateTime criadoEm,
        boolean adminPrincipal
) {
    public static UsuarioResponse fromEntity(Usuario u) {
        return fromEntity(u, false);
    }

    public static UsuarioResponse fromEntity(Usuario u, boolean adminPrincipal) {
        return new UsuarioResponse(
                u.getId(),
                u.getNome(),
                u.getEmail(),
                u.getDataNascimento(),
                u.getRole(),
                u.getCriadoEm(),
                adminPrincipal
        );
    }
}
