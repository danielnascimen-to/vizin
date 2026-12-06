package com.vizin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record AtualizarPerfilRequest(
        @NotBlank(message = "Informe seu nome completo.")
        @Size(min = 2, max = 120, message = "O nome deve ter entre 2 e 120 caracteres.")
        String nome,

        @NotNull(message = "Informe a data de nascimento.")
        LocalDate dataNascimento,

        @Size(max = 120)
        String senhaAtual,

        @Size(max = 120)
        String novaSenha
) {
}
