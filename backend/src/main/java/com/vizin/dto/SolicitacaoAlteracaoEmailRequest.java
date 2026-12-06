package com.vizin.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SolicitacaoAlteracaoEmailRequest(
        @NotBlank(message = "Informe o novo e-mail desejado.")
        @Email(message = "Informe um endereço de e-mail válido.")
        @Size(max = 120, message = "O e-mail deve ter no máximo 120 caracteres.")
        String novoEmail,

        @Size(max = 400, message = "O motivo deve ter no máximo 400 caracteres.")
        String motivo
) {
}
