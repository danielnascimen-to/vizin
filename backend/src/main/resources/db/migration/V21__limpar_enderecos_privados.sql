-- Minimização de dados (LGPD): remove endereço completo e coordenadas de negócios configurados para exibir apenas o bairro
UPDATE empreendedores
SET endereco_completo = NULL,
    latitude = NULL,
    longitude = NULL
WHERE exibir_endereco_completo = FALSE
  AND (endereco_completo IS NOT NULL OR latitude IS NOT NULL OR longitude IS NOT NULL);
