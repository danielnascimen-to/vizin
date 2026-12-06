package com.vizin.dto;

import com.vizin.model.Role;
import com.vizin.model.Usuario;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record PerfilUsuarioResponse(
        Long id,
        String nome,
        String email,
        LocalDate dataNascimento,
        Role role,
        LocalDateTime criadoEm,
        SolicitacaoAlteracaoEmailResponse solicitacaoEmailPendente
) {
    public static PerfilUsuarioResponse fromEntity(
            Usuario u,
            SolicitacaoAlteracaoEmailResponse pendente
    ) {
        return new PerfilUsuarioResponse(
                u.getId(),
                u.getNome(),
                u.getEmail(),
                u.getDataNascimento(),
                u.getRole(),
                u.getCriadoEm(),
                pendente
        );
    }
}
