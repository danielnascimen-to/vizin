ALTER TABLE usuarios
    ADD COLUMN token_version INT NOT NULL DEFAULT 1;

CREATE TABLE refresh_tokens (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT NOT NULL,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expira_em DATETIME NOT NULL,
    revogado BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_refresh_token_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE INDEX idx_refresh_token_usuario ON refresh_tokens (usuario_id, revogado);
CREATE INDEX idx_refresh_token_expira ON refresh_tokens (expira_em);
