ALTER TABLE usuarios
    ADD COLUMN admin_principal BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE solicitacoes_exclusao_avaliacao
    ADD COLUMN decidido_por_usuario_id BIGINT NULL;

ALTER TABLE solicitacoes_alteracao_email
    ADD COLUMN decidido_por_usuario_id BIGINT NULL;

ALTER TABLE solicitacoes_exclusao_negocio
    ADD COLUMN decidido_por_usuario_id BIGINT NULL;

ALTER TABLE solicitacoes_master
    ADD COLUMN decidido_por_usuario_id BIGINT NULL;

ALTER TABLE avaliacoes
    ADD CONSTRAINT chk_avaliacoes_nota CHECK (nota BETWEEN 1 AND 5);

UPDATE notificacoes
SET lida = TRUE
WHERE usuario_id IS NULL AND para_admin = TRUE;
