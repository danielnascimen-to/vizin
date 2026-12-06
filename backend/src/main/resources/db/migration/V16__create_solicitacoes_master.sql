CREATE TABLE solicitacoes_master (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tipo_acao VARCHAR(30) NOT NULL,
    alvo_id BIGINT NULL,
    alvo_resumo VARCHAR(200) NOT NULL,
    dados_json TEXT NULL,
    motivo VARCHAR(400) NULL,
    solicitante_usuario_id BIGINT NULL,
    solicitante_nome VARCHAR(120) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDENTE',
    resposta_master VARCHAR(300) NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolvido_em DATETIME NULL,
    CONSTRAINT fk_sol_master_solicitante
        FOREIGN KEY (solicitante_usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

CREATE INDEX idx_sol_master_status ON solicitacoes_master (status, criado_em);
CREATE INDEX idx_sol_master_tipo_alvo ON solicitacoes_master (tipo_acao, alvo_id, status);
