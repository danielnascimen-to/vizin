package com.vizin.util;

import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

public final class PasswordPolicy {

    public static final String REGEX =
            "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9\\s])\\S{8,72}$";

    public static final String MESSAGE =
            "A senha deve ter entre 8 e 72 caracteres (máx. 72 bytes), com letra maiúscula, minúscula, número e símbolo, sem espaços.";

    private static final Pattern PATTERN = Pattern.compile(REGEX);

    private PasswordPolicy() {
    }

    public static void validar(String senha) {
        if (senha == null || senha.isEmpty()) {
            throw new IllegalArgumentException(MESSAGE);
        }
        int bytes = senha.getBytes(StandardCharsets.UTF_8).length;
        if (bytes < 8 || bytes > 72 || !PATTERN.matcher(senha).matches()) {
            throw new IllegalArgumentException(MESSAGE);
        }
    }
}
