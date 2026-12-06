ALTER TABLE empreendedores DROP INDEX email;
CREATE INDEX idx_empreendedores_email ON empreendedores (email);

CREATE TABLE solicitacoes_exclusao_negocio (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    empreendedor_id BIGINT NULL,
    nome_negocio_snapshot VARCHAR(120) NOT NULL,
    ramo_atuacao_snapshot VARCHAR(80) NOT NULL,
    solicitante_usuario_id BIGINT NOT NULL,
    solicitante_nome VARCHAR(120) NOT NULL,
    motivo VARCHAR(400) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDENTE',
    resposta_admin VARCHAR(300) NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolvido_em DATETIME NULL,
    CONSTRAINT fk_sol_excl_neg_emp
        FOREIGN KEY (empreendedor_id) REFERENCES empreendedores(id) ON DELETE SET NULL,
    CONSTRAINT fk_sol_excl_neg_user
        FOREIGN KEY (solicitante_usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE INDEX idx_sol_excl_neg_status ON solicitacoes_exclusao_negocio (status, criado_em);
CREATE INDEX idx_sol_excl_neg_emp ON solicitacoes_exclusao_negocio (empreendedor_id, status);
