package com.vizin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DecisaoExclusaoNegocioRequest(
        @NotBlank(message = "Informe o status da decisão (APROVADA ou REJEITADA).")
        String status,

        @Size(max = 300, message = "A justificativa deve ter no máximo 300 caracteres.")
        String respostaAdmin
) {
}
