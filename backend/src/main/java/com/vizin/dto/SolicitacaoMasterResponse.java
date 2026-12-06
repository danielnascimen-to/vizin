package com.vizin.dto;

import com.vizin.model.SolicitacaoMaster;

import java.time.LocalDateTime;

public record SolicitacaoMasterResponse(
        Long id,
        String tipoAcao,
        Long alvoId,
        String alvoResumo,
        String dadosJson,
        String motivo,
        Long solicitanteUsuarioId,
        String solicitanteNome,
        String status,
        String respostaMaster,
        LocalDateTime criadoEm,
        LocalDateTime resolvidoEm
) {
    public static SolicitacaoMasterResponse fromEntity(SolicitacaoMaster s) {
        return new SolicitacaoMasterResponse(
                s.getId(),
                s.getTipoAcao(),
                s.getAlvoId(),
                s.getAlvoResumo(),
                s.getDadosJson(),
                s.getMotivo(),
                s.getSolicitanteUsuarioId(),
                s.getSolicitanteNome(),
                s.getStatus(),
                s.getRespostaMaster(),
                s.getCriadoEm(),
                s.getResolvidoEm()
        );
    }
}
