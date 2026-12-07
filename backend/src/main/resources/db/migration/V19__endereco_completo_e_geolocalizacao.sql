ALTER TABLE empreendedores
    ADD COLUMN endereco_completo VARCHAR(220) NULL,
    ADD COLUMN exibir_endereco_completo BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN latitude DOUBLE NULL,
    ADD COLUMN longitude DOUBLE NULL;

CREATE INDEX idx_notificacoes_ref_lida
    ON notificacoes (target_tab, target_secao, referencia_id, lida);
