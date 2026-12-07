-- =====================================================================
-- Fotos coerentes com o nome de cada prato.
-- Cada UPDATE só troca a foto se ela ainda for a original do seed
-- (não sobrescreve uma foto que o admin tenha trocado pelo painel).
-- Pratos sem foto adequada ficam com foto_url NULL: o site mostra um
-- ícone neutro da categoria em vez de uma imagem que não combina.
-- =====================================================================

-- Fotos substituídas por imagens que mostram o prato certo
UPDATE prato SET foto_url = 'https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?w=800'
 WHERE id = 3   AND foto_url = 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800';  -- Pizza Calabresa
UPDATE prato SET foto_url = 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=800'
 WHERE id = 4   AND foto_url = 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=800';  -- Frango Grelhado Executivo
UPDATE prato SET foto_url = 'https://images.unsplash.com/photo-1494597564530-871f2b93ac55?w=800'
 WHERE id = 5   AND foto_url = 'https://images.unsplash.com/photo-1590301157890-4810ed352733?w=800';  -- Açaí 500ml (era uma salada)
UPDATE prato SET foto_url = 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=800'
 WHERE id = 7   AND foto_url = 'https://images.unsplash.com/photo-1581636625402-29b2a704ef13?w=800';  -- Refrigerante Lata (latas)
UPDATE prato SET foto_url = 'https://images.unsplash.com/photo-1567103472667-6898f3a79cf2?w=800'
 WHERE id = 135 AND foto_url = 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=800';  -- Refrigerante 2L (garrafa)
UPDATE prato SET foto_url = 'https://images.unsplash.com/photo-1630431341973-02e1b662ec35?w=800'
 WHERE id = 124 AND foto_url = 'https://images.unsplash.com/photo-1576107232684-1279f390859f?w=800';  -- Mandioca Frita

-- Sem foto adequada por enquanto: melhor um ícone neutro do que uma foto errada
UPDATE prato SET foto_url = NULL
 WHERE id = 117 AND foto_url = 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800';  -- Strogonoff (era curry)
UPDATE prato SET foto_url = NULL
 WHERE id = 119 AND foto_url = 'https://images.unsplash.com/photo-1562802378-063ec186a863?w=800';  -- Temaki (era sashimi)
UPDATE prato SET foto_url = NULL
 WHERE id = 126 AND foto_url = 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=800';  -- Calabresa Acebolada (era rosbife)
UPDATE prato SET foto_url = NULL
 WHERE id = 128 AND foto_url = 'https://images.unsplash.com/photo-1543573852-1a71a6ce19bc?w=800';   -- Açaí Turbinado (era iogurte)
UPDATE prato SET foto_url = NULL
 WHERE id = 131 AND foto_url = 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=800';   -- Pudim (era sorvete com calda)
