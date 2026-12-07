package com.vizin.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.vizin.model.Avaliacao;

import java.time.LocalDateTime;

public record AvaliacaoItemResponse(
        Long id,
        @JsonIgnore Long usuarioId,
        String autorNome,
        int nota,
        String comentario,
        boolean podeExcluir,
        boolean podeSolicitarExclusao,
        boolean exclusaoSolicitada,
        LocalDateTime criadoEm,
        LocalDateTime atualizadoEm
) {
    public static AvaliacaoItemResponse fromEntity(
            Avaliacao a,
            Long usuarioLogadoId,
            boolean isAdminPrincipal,
            boolean ehDonoAlvo,
            boolean exclusaoSolicitada
    ) {
        boolean donoComentario = usuarioLogadoId != null && usuarioLogadoId.equals(a.getUsuarioId());
        boolean podeExcluir = donoComentario || isAdminPrincipal;
        boolean podeSolicitar = ehDonoAlvo && !podeExcluir && !exclusaoSolicitada;
        return new AvaliacaoItemResponse(
                a.getId(),
                a.getUsuarioId(),
                a.getAutorNome(),
                a.getNota(),
                a.getComentario(),
                podeExcluir,
                podeSolicitar,
                exclusaoSolicitada,
                a.getCriadoEm(),
                a.getAtualizadoEm()
        );
    }
}
