CREATE TABLE solicitacoes_alteracao_email (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT NOT NULL,
    usuario_nome_snapshot VARCHAR(120) NOT NULL,
    email_atual VARCHAR(120) NOT NULL,
    novo_email VARCHAR(120) NOT NULL,
    motivo VARCHAR(400) NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDENTE',
    resposta_admin VARCHAR(300) NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolvido_em DATETIME NULL,
    CONSTRAINT fk_sol_email_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE INDEX idx_sol_email_status ON solicitacoes_alteracao_email(status, criado_em);
CREATE INDEX idx_sol_email_usuario ON solicitacoes_alteracao_email(usuario_id, status);
