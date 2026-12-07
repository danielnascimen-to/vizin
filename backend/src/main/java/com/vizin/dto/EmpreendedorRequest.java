package com.vizin.dto;

import com.vizin.enums.TipoAtendimento;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EmpreendedorRequest(
        @NotBlank(message = "O nome é obrigatório.")
        @Size(max = 120, message = "O nome deve ter no máximo 120 caracteres.")
        String nome,

        @NotBlank(message = "O nome do negócio é obrigatório.")
        @Size(max = 120, message = "O nome do negócio deve ter no máximo 120 caracteres.")
        String nomeNegocio,

        @NotBlank(message = "O ramo de atuação é obrigatório.")
        @Size(max = 80, message = "O ramo de atuação deve ter no máximo 80 caracteres.")
        String ramoAtuacao,

        @NotBlank(message = "O telefone é obrigatório.")
        @Size(max = 20, message = "O telefone deve ter no máximo 20 caracteres.")
        String telefone,

        @NotBlank(message = "O e-mail é obrigatório.")
        @Email(message = "Informe um e-mail válido.")
        @Size(max = 120, message = "O e-mail deve ter no máximo 120 caracteres.")
        String email,

        @NotBlank(message = "A localização é obrigatória.")
        @Size(max = 120, message = "A localização deve ter no máximo 120 caracteres.")
        String localizacao,

        TipoAtendimento tipoAtendimento,

        @Size(max = 60, message = "O Instagram deve ter no máximo 60 caracteres.")
        String instagram,

        @Size(max = 255, message = "O link de portfólio/site deve ter no máximo 255 caracteres.")
        String sitePortfolio,

        @Size(max = 600000, message = "A imagem excede o tamanho máximo permitido.")
        String imagemUrl,

        @Size(max = 220, message = "O endereço completo deve ter no máximo 220 caracteres.")
        String enderecoCompleto,

        Boolean exibirEnderecoCompleto,

        @DecimalMin(value = "-90.0", message = "Latitude inválida.")
        @DecimalMax(value = "90.0", message = "Latitude inválida.")
        Double latitude,

        @DecimalMin(value = "-180.0", message = "Longitude inválida.")
        @DecimalMax(value = "180.0", message = "Longitude inválida.")
        Double longitude
) {
}
