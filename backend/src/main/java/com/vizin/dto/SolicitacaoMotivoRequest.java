package com.vizin.dto;

import jakarta.validation.constraints.Size;

public record SolicitacaoMotivoRequest(
        @Size(max = 400, message = "O motivo deve ter no máximo 400 caracteres.")
        String motivo
) {
}
