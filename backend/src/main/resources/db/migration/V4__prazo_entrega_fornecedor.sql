-- =====================================================================
-- Prazo de entrega por produto do fornecedor: a cotação passa a comparar
-- preço x rapidez (ex.: atacadão mais barato, porém mais lento).
-- =====================================================================

ALTER TABLE fornecedor_produto
    ADD COLUMN prazo_entrega_dias INT NOT NULL DEFAULT 2 CHECK (prazo_entrega_dias BETWEEN 0 AND 60);

-- Prazos típicos por fornecedor de demonstração
UPDATE fornecedor_produto SET prazo_entrega_dias = 1 WHERE fornecedor_id IN (1, 2, 105);  -- açougue, hortifruti, peixaria
UPDATE fornecedor_produto SET prazo_entrega_dias = 4 WHERE fornecedor_id IN (3, 106);     -- atacadistas
UPDATE fornecedor_produto SET prazo_entrega_dias = 2 WHERE fornecedor_id = 4;             -- laticínios

-- Atacadistas: preço menor em troca de entrega mais lenta (para a cotação mostrar o trade-off)
UPDATE fornecedor_produto SET preco = 42.0000 WHERE fornecedor_id = 3 AND ingrediente_id = 1;    -- blend bovino (R$/kg)
UPDATE fornecedor_produto SET preco = 7.2000  WHERE fornecedor_id = 3 AND ingrediente_id = 5;    -- tomate (R$/kg)
UPDATE fornecedor_produto SET preco = 10.9000 WHERE fornecedor_id = 106 AND ingrediente_id = 137; -- arroz japonês (R$/kg)
UPDATE fornecedor_produto SET preco = 79.0000 WHERE fornecedor_id = 3 AND ingrediente_id = 141;  -- parmesão (R$/kg)

-- Registra os novos preços no histórico (gráfico de evolução da cotação)
INSERT INTO preco_historico (fornecedor_id, ingrediente_id, preco, origem)
SELECT fornecedor_id, ingrediente_id, preco, 'CATALOGO' FROM fornecedor_produto
WHERE (fornecedor_id, ingrediente_id) IN ((3, 1), (3, 5), (106, 137), (3, 141));
