-- Remove do cardápio os 2 pratos que ficaram sem foto (Açaí Turbinado 700ml e Pudim de Leite).
-- Só mexe neles se ainda estiverem sem foto (se o admin colocou uma foto, ficam como estão).
-- Prato que nunca foi pedido: apagado de vez (ficha técnica junto).
-- Prato que já aparece em algum pedido: só fica INATIVO (RN06), para não quebrar o histórico.

UPDATE prato SET status = 'INATIVO'
 WHERE id IN (128, 131) AND foto_url IS NULL
   AND EXISTS (SELECT 1 FROM pedido_item pi WHERE pi.prato_id = prato.id);

DELETE FROM ficha_tecnica
 WHERE prato_id IN (SELECT id FROM prato
                     WHERE id IN (128, 131) AND foto_url IS NULL
                       AND NOT EXISTS (SELECT 1 FROM pedido_item pi WHERE pi.prato_id = prato.id));

DELETE FROM prato
 WHERE id IN (128, 131) AND foto_url IS NULL
   AND NOT EXISTS (SELECT 1 FROM pedido_item pi WHERE pi.prato_id = prato.id);
