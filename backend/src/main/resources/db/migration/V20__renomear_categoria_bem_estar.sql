-- Renomeia categoria/ramo 'Saúde e Bem-estar' para 'Bem-estar e Cuidados Pessoais'
UPDATE servicos
SET categoria = 'Bem-estar e Cuidados Pessoais'
WHERE categoria = 'Saúde e Bem-estar';

UPDATE empreendedores
SET ramo_atuacao = 'Bem-estar e Cuidados Pessoais'
WHERE ramo_atuacao = 'Saúde e Bem-estar';
