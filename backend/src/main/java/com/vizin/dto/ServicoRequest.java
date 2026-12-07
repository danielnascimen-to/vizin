package com.vizin.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ServicoRequest(
        @NotBlank(message = "O título é obrigatório.")
        @Size(max = 120, message = "O título deve ter no máximo 120 caracteres.")
        String titulo,

        @NotBlank(message = "A descrição é obrigatória.")
        @Size(max = 2000, message = "A descrição deve ter no máximo 2000 caracteres.")
        String descricao,

        @NotNull(message = "O preço é obrigatório.")
        @DecimalMin(value = "0.00", message = "O preço não pode ser negativo.")
        @Digits(integer = 8, fraction = 2, message = "O preço deve ter no máximo 8 dígitos inteiros e 2 casas decimais.")
        BigDecimal preco,

        @NotBlank(message = "A categoria é obrigatória.")
        @Size(max = 80, message = "A categoria deve ter no máximo 80 caracteres.")
        String categoria,

        @NotNull(message = "O empreendedor é obrigatório.")
        @Positive(message = "O ID do empreendedor deve ser positivo.")
        Long empreendedorId,

        @Size(max = 600000, message = "A imagem enviada excede o tamanho máximo permitido.")
        String imagemUrl
) {
}
