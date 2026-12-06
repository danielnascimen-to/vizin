package com.vizin.dto;

import com.vizin.model.SolicitacaoExclusaoNegocio;

import java.time.LocalDateTime;

public record SolicitacaoExclusaoNegocioResponse(
        Long id,
        Long empreendedorId,
        String nomeNegocio,
        String ramoAtuacao,
        String solicitanteNome,
        String motivo,
        String status,
        String respostaAdmin,
        LocalDateTime criadoEm,
        LocalDateTime resolvidoEm
) {
    public static SolicitacaoExclusaoNegocioResponse fromEntity(SolicitacaoExclusaoNegocio s) {
        return new SolicitacaoExclusaoNegocioResponse(
                s.getId(),
                s.getEmpreendedorId(),
                s.getNomeNegocioSnapshot(),
                s.getRamoAtuacaoSnapshot(),
                s.getSolicitanteNome(),
                s.getMotivo(),
                s.getStatus(),
                s.getRespostaAdmin(),
                s.getCriadoEm(),
                s.getResolvidoEm()
        );
    }
}
