package com.vizin.dto;

import com.vizin.enums.StatusModeracao;
import com.vizin.enums.TipoAtendimento;
import com.vizin.model.Empreendedor;

import java.time.LocalDateTime;

public record EmpreendedorResponse(
        Long id,
        String nome,
        String nomeNegocio,
        String ramoAtuacao,
        String telefone,
        String email,
        String localizacao,
        String enderecoCompleto,
        boolean exibirEnderecoCompleto,
        Double latitude,
        Double longitude,
        TipoAtendimento tipoAtendimento,
        String instagram,
        String sitePortfolio,
        String imagemUrl,
        StatusModeracao status,
        String motivoRejeicao,
        Long usuarioId,
        LocalDateTime criadoEm
) {
    public static EmpreendedorResponse fromEntity(Empreendedor e, boolean exibirDadosPrivados) {
        Long donoId = e.getUsuario() != null ? e.getUsuario().getId() : null;
        String motivoVisivel = exibirDadosPrivados ? e.getMotivoRejeicao() : null;

        boolean podeVerEnderecoExato = e.isExibirEnderecoCompleto() || exibirDadosPrivados;
        String enderecoVisivel = podeVerEnderecoExato ? e.getEnderecoCompleto() : null;
        Double latVisivel = podeVerEnderecoExato ? e.getLatitude() : null;
        Double lngVisivel = podeVerEnderecoExato ? e.getLongitude() : null;

        return new EmpreendedorResponse(
                e.getId(),
                e.getNome(),
                e.getNomeNegocio(),
                e.getRamoAtuacao(),
                e.getTelefone(),
                e.getEmail(),
                e.getLocalizacao(),
                enderecoVisivel,
                e.isExibirEnderecoCompleto(),
                latVisivel,
                lngVisivel,
                e.getTipoAtendimento(),
                e.getInstagram(),
                e.getSitePortfolio(),
                e.getImagemUrl(),
                e.getStatus(),
                motivoVisivel,
                donoId,
                e.getCriadoEm()
        );
    }
}
