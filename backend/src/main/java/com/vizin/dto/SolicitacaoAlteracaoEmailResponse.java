package com.vizin.dto;

import com.vizin.model.SolicitacaoAlteracaoEmail;

import java.time.LocalDateTime;

public record SolicitacaoAlteracaoEmailResponse(
        Long id,
        Long usuarioId,
        String usuarioNome,
        String emailAtual,
        String novoEmail,
        String motivo,
        String status,
        String respostaAdmin,
        LocalDateTime criadoEm,
        LocalDateTime resolvidoEm
) {
    public static SolicitacaoAlteracaoEmailResponse fromEntity(SolicitacaoAlteracaoEmail s) {
        return new SolicitacaoAlteracaoEmailResponse(
                s.getId(),
                s.getUsuarioId(),
                s.getUsuarioNomeSnapshot(),
                s.getEmailAtual(),
                s.getNovoEmail(),
                s.getMotivo(),
                s.getStatus(),
                s.getRespostaAdmin(),
                s.getCriadoEm(),
                s.getResolvidoEm()
        );
    }
}
