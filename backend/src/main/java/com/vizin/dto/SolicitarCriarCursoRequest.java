package com.vizin.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SolicitarCriarCursoRequest(
        @NotBlank(message = "O título é obrigatório.")
        @Size(max = 150, message = "O título deve ter no máximo 150 caracteres.")
        String titulo,

        @NotBlank(message = "A descrição é obrigatória.")
        @Size(max = 2000, message = "A descrição deve ter no máximo 2000 caracteres.")
        String descricao,

        @NotBlank(message = "O instrutor é obrigatório.")
        @Size(max = 120, message = "O nome do instrutor deve ter no máximo 120 caracteres.")
        String instrutor,

        @NotNull(message = "A carga horária é obrigatória.")
        @Min(value = 1, message = "A carga horária deve ser de pelo menos 1 hora.")
        @Max(value = 1000, message = "A carga horária deve ser de no máximo 1000 horas.")
        Integer cargaHoraria,

        @NotBlank(message = "A categoria é obrigatória.")
        @Size(max = 80, message = "A categoria deve ter no máximo 80 caracteres.")
        String categoria,

        @NotBlank(message = "O link de acesso é obrigatório.")
        @Size(max = 255, message = "O link de acesso deve ter no máximo 255 caracteres.")
        String linkAcesso,

        @Size(max = 400, message = "O motivo deve ter no máximo 400 caracteres.")
        String motivo
) {
}
