package com.vizin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DecisaoMasterRequest(
        @NotBlank(message = "Informe a decisão (APROVADA ou REJEITADA).")
        String status,

        @Size(max = 300, message = "A justificativa deve ter no máximo 300 caracteres.")
        String respostaMaster
) {
}
