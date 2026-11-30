-- =====================================================================
-- FlashFood · Comanda Digital — dados iniciais (seed)
-- Senha de todos os usuários de demonstração: senha123 (BCrypt)
-- TROQUE as senhas em produção pela tela "Usuários" / "Minha conta".
-- =====================================================================

SET TIME ZONE 'America/Sao_Paulo';

INSERT INTO usuario (id, nome, email, senha_hash, perfil, telefone, endereco) VALUES
 (1, 'Administrador FlashFood', 'admin@email.com',      '$2a$10$MA5ApuAFVMgsECKlcMtm/uvmKGg/zsAlArYNn/FWfVW36W.bnPsg6', 'ADMIN',      '(11) 90000-0001', NULL),
 (2, 'Gerente de Operações',    'gerente@email.com',    '$2a$10$MA5ApuAFVMgsECKlcMtm/uvmKGg/zsAlArYNn/FWfVW36W.bnPsg6', 'GERENTE',    '(11) 90000-0002', NULL),
 (3, 'Chef Cozinheiro',         'cozinheiro@email.com', '$2a$10$MA5ApuAFVMgsECKlcMtm/uvmKGg/zsAlArYNn/FWfVW36W.bnPsg6', 'COZINHEIRO', '(11) 90000-0003', NULL),
 (4, 'Cliente Demonstração',    'cliente@email.com',    '$2a$10$MA5ApuAFVMgsECKlcMtm/uvmKGg/zsAlArYNn/FWfVW36W.bnPsg6', 'CLIENTE',    '(11) 98888-7777', 'Rua das Flores, 123 - Capão Redondo, São Paulo/SP');

INSERT INTO categoria (id, nome, descricao, ordem) VALUES
 (1, 'Lanches',            'Hambúrgueres artesanais e sanduíches', 1),
 (2, 'Pizzas',             'Pizzas de massa fina assadas na hora', 2),
 (3, 'Pratos Executivos',  'Refeições completas do dia a dia',     3),
 (4, 'Açaí',               'Açaí cremoso com acompanhamentos',     4),
 (5, 'Sobremesas',         'Doces para fechar com chave de ouro',  5),
 (6, 'Bebidas',            'Refrigerantes e bebidas geladas',      6);

INSERT INTO ingrediente (id, nome, sku, unidade_padrao, estoque_minimo, custo_unitario) VALUES
 (1,  'Blend bovino',          'BOV-001', 'G',  2000, 0.0450),
 (2,  'Pão brioche',           'PAO-001', 'UN',   20, 2.8000),
 (3,  'Queijo cheddar',        'QJO-001', 'G',  1000, 0.0650),
 (4,  'Alface',                'ALF-001', 'G',   500, 0.0120),
 (5,  'Tomate',                'TOM-001', 'G',  1000, 0.0080),
 (6,  'Molho especial',        'MOL-001', 'ML',  500, 0.0320),
 (7,  'Massa de pizza',        'MAS-001', 'UN',   10, 3.5000),
 (8,  'Molho de tomate',       'MTO-001', 'ML', 1000, 0.0150),
 (9,  'Mussarela',             'MUS-001', 'G',  2000, 0.0420),
 (10, 'Calabresa',             'CAL-001', 'G',  1000, 0.0380),
 (11, 'Cebola',                'CEB-001', 'G',  1000, 0.0060),
 (12, 'Polpa de açaí',         'ACA-001', 'G',  3000, 0.0180),
 (13, 'Granola',               'GRA-001', 'G',   500, 0.0250),
 (14, 'Banana',                'BAN-001', 'G',  1000, 0.0070),
 (15, 'Leite condensado',      'LCO-001', 'ML',  500, 0.0300),
 (16, 'Refrigerante lata',     'REF-001', 'UN',   24, 2.6000),
 (17, 'Arroz',                 'ARR-001', 'G',  3000, 0.0060),
 (18, 'Feijão',                'FEI-001', 'G',  2000, 0.0090),
 (19, 'Filé de frango',        'FRA-001', 'G',  3000, 0.0280),
 (20, 'Chocolate meio amargo', 'CHO-001', 'G',   500, 0.0600),
 (21, 'Farinha de trigo',      'FAR-001', 'G',  2000, 0.0050),
 (22, 'Ovo',                   'OVO-001', 'UN',   30, 0.8000),
 (23, 'Batata',                'BAT-001', 'G',  3000, 0.0060),
 (24, 'Óleo de soja',          'OLE-001', 'ML', 2000, 0.0090);

INSERT INTO prato (id, categoria_id, nome, descricao, foto_url, preco_venda, tempo_preparo_min, status) VALUES
 (1, 1, 'Hambúrguer Artesanal', 'Blend bovino de 180g, queijo cheddar derretido, alface, tomate e molho especial no pão brioche.',
     'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800', 39.90, 25, 'ATIVO'),
 (2, 1, 'X-Salada Clássico', 'Hambúrguer bovino, cheddar, alface e tomate no pão brioche. Simples e bem feito.',
     'https://images.unsplash.com/photo-1550547660-d9450f859349?w=800', 32.90, 20, 'ATIVO'),
 (3, 2, 'Pizza Calabresa', 'Molho de tomate, mussarela, calabresa fatiada e cebola. Massa fina e crocante.',
     'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800', 69.90, 35, 'ATIVO'),
 (4, 3, 'Frango Grelhado Executivo', 'Filé de frango grelhado, arroz, feijão, batata frita e salada.',
     'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=800', 34.90, 30, 'ATIVO'),
 (5, 4, 'Açaí 500ml', 'Açaí cremoso com granola, banana e leite condensado.',
     'https://images.unsplash.com/photo-1590301157890-4810ed352733?w=800', 32.90, 10, 'ATIVO'),
 (6, 5, 'Brownie de Chocolate', 'Brownie úmido de chocolate meio amargo. Fatia individual.',
     'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=800', 16.90, 10, 'ATIVO'),
 (7, 6, 'Refrigerante Lata', 'Lata 350ml bem gelada.',
     'https://images.unsplash.com/photo-1581636625402-29b2a704ef13?w=800', 8.00, 2, 'ATIVO');

INSERT INTO ficha_tecnica (id, prato_id, rendimento, modo_preparo) VALUES
 (1, 1, 1, E'1. Modele o blend de 180g e tempere com sal e pimenta.\n2. Grelhe por 3 min de cada lado.\n3. Derreta o cheddar sobre a carne.\n4. Toste o pão brioche.\n5. Monte: pão, molho, alface, tomate, carne com cheddar, pão.'),
 (2, 2, 1, E'1. Grelhe o hambúrguer.\n2. Derreta o cheddar.\n3. Monte com alface e tomate no pão tostado.'),
 (3, 3, 1, E'1. Abra a massa.\n2. Espalhe o molho de tomate.\n3. Cubra com mussarela, calabresa e cebola.\n4. Asse a 280°C por 8 a 10 minutos.'),
 (4, 4, 1, E'1. Tempere e grelhe o frango.\n2. Frite a batata.\n3. Monte o prato com arroz, feijão, frango, batata e salada.'),
 (5, 5, 1, E'1. Bata a polpa até ficar cremosa.\n2. Sirva no copo de 500ml.\n3. Finalize com granola, banana e leite condensado.'),
 (6, 6, 8, E'1. Derreta o chocolate.\n2. Misture ovos e farinha.\n3. Asse por 25 minutos a 180°C.\n4. Corte em 8 fatias.'),
 (7, 7, 1, 'Servir gelado.');

INSERT INTO ficha_tecnica_item (ficha_tecnica_id, ingrediente_id, quantidade, unidade, fator_correcao) VALUES
 -- Hambúrguer Artesanal (exemplo do SRS: custo R$ 15,30 · food cost 38,3%)
 (1, 1, 180, 'G', 1.00), (1, 2, 1, 'UN', 1.00), (1, 3, 40, 'G', 1.00),
 (1, 4, 30, 'G', 1.40), (1, 5, 50, 'G', 1.25), (1, 6, 25, 'ML', 1.00),
 -- X-Salada
 (2, 1, 150, 'G', 1.00), (2, 2, 1, 'UN', 1.00), (2, 3, 30, 'G', 1.00), (2, 4, 20, 'G', 1.40), (2, 5, 40, 'G', 1.25),
 -- Pizza Calabresa
 (3, 7, 1, 'UN', 1.00), (3, 8, 120, 'ML', 1.00), (3, 9, 250, 'G', 1.00), (3, 10, 150, 'G', 1.00), (3, 11, 80, 'G', 1.10),
 -- Frango Executivo
 (4, 17, 150, 'G', 1.00), (4, 18, 120, 'G', 1.00), (4, 19, 200, 'G', 1.15), (4, 4, 30, 'G', 1.40),
 (4, 5, 50, 'G', 1.25), (4, 23, 200, 'G', 1.20), (4, 24, 30, 'ML', 1.00),
 -- Açaí
 (5, 12, 400, 'G', 1.00), (5, 13, 40, 'G', 1.00), (5, 14, 80, 'G', 1.30), (5, 15, 30, 'ML', 1.00),
 -- Brownie (rende 8 fatias)
 (6, 20, 400, 'G', 1.00), (6, 21, 200, 'G', 1.00), (6, 22, 4, 'UN', 1.00), (6, 15, 100, 'ML', 1.00),
 -- Refrigerante
 (7, 16, 1, 'UN', 1.00);

INSERT INTO fornecedor (id, razao_social, cnpj, telefone, email, categorias_produtos) VALUES
 (1, 'Açougue Bom Corte Ltda',        '11222333000181', '(11) 3333-1001', 'vendas@bomcorte.com.br',   'Carnes, aves'),
 (2, 'Hortifruti Verde Vale ME',      '45321987000184', '(11) 3333-1002', 'pedidos@verdevale.com.br', 'Hortaliças, frutas, legumes'),
 (3, 'Distribuidora Atacadão Food SA', '78345612000103', '(11) 3333-1003', 'comercial@atacadaofood.com.br', 'Laticínios, mercearia, bebidas, embalados'),
 (4, 'Laticínios Serra Azul Ltda',    '26489135000156', '(11) 3333-1004', 'contato@serraazul.com.br', 'Laticínios');

INSERT INTO fornecedor_produto (fornecedor_id, ingrediente_id, preco, unidade_venda) VALUES
 (1, 1, 45.0000, 'KG'), (1, 19, 28.0000, 'KG'),
 (2, 4, 12.0000, 'KG'), (2, 5, 8.0000, 'KG'), (2, 11, 6.0000, 'KG'), (2, 14, 7.0000, 'KG'), (2, 23, 6.0000, 'KG'),
 (3, 1, 49.0000, 'KG'), (3, 2, 2.8000, 'UN'), (3, 5, 9.5000, 'KG'), (3, 6, 32.0000, 'L'), (3, 7, 3.5000, 'UN'),
 (3, 8, 15.0000, 'L'), (3, 10, 38.0000, 'KG'), (3, 12, 18.0000, 'KG'), (3, 13, 25.0000, 'KG'), (3, 15, 30.0000, 'L'),
 (3, 16, 2.6000, 'UN'), (3, 17, 6.0000, 'KG'), (3, 18, 9.0000, 'KG'), (3, 20, 60.0000, 'KG'), (3, 21, 5.0000, 'KG'),
 (3, 22, 0.8000, 'UN'), (3, 24, 9.0000, 'L'),
 (4, 3, 65.0000, 'KG'), (4, 9, 42.0000, 'KG'), (4, 15, 28.5000, 'L');

-- Histórico de preços (alguns pontos no passado para o gráfico de evolução)
INSERT INTO preco_historico (fornecedor_id, ingrediente_id, preco, origem, created_at) VALUES
 (1, 1, 40.0000, 'CATALOGO', NOW() - INTERVAL '90 days'),
 (1, 1, 42.5000, 'COMPRA',   NOW() - INTERVAL '60 days'),
 (1, 1, 44.0000, 'COMPRA',   NOW() - INTERVAL '30 days'),
 (1, 1, 45.0000, 'CATALOGO', NOW() - INTERVAL '5 days'),
 (3, 1, 47.0000, 'CATALOGO', NOW() - INTERVAL '60 days'),
 (3, 1, 49.0000, 'CATALOGO', NOW() - INTERVAL '10 days'),
 (2, 5, 6.5000,  'CATALOGO', NOW() - INTERVAL '60 days'),
 (2, 5, 8.0000,  'CATALOGO', NOW() - INTERVAL '10 days'),
 (3, 5, 9.5000,  'CATALOGO', NOW() - INTERVAL '10 days');

-- Estoque inicial (entrada manual de ajuste). Cebola e ovo propositalmente abaixo do mínimo.
INSERT INTO estoque_movimentacao (ingrediente_id, tipo, quantidade, motivo, lote, validade, custo_unitario, observacao, usuario_id)
SELECT i.id, 'ENTRADA', q.qtd, 'AJUSTE', 'INICIAL', CURRENT_DATE + 30, i.custo_unitario, 'Estoque inicial (seed)', 1
FROM ingrediente i
JOIN (VALUES (1, 9000), (2, 60), (3, 4000), (4, 2500), (5, 5000), (6, 3000), (7, 40), (8, 6000),
             (9, 9000), (10, 5000), (11, 600), (12, 12000), (13, 2000), (14, 4000), (15, 3000), (16, 96),
             (17, 15000), (18, 10000), (19, 12000), (20, 2400), (21, 5000), (22, 12), (23, 12000), (24, 8000))
     AS q(id, qtd) ON q.id = i.id;

-- Pedidos históricos (últimos 14 dias) para alimentar o dashboard
DO $$
DECLARE
    d   INT;
    n   INT;
    pid BIGINT;
    ts  TIMESTAMP;
BEGIN
    FOR d IN 1..14 LOOP
        FOR n IN 1..(3 + (d % 4)) LOOP
            ts := date_trunc('day', NOW()) - (d || ' days')::INTERVAL + ((11 + n) || ' hours')::INTERVAL;
            INSERT INTO pedido (cliente_id, status, canal, valor_total, forma_pagamento, pago, estoque_baixado,
                                endereco_entrega, created_at, updated_at)
            VALUES (4, 'FINALIZADO', 'SITE', 0, 'PIX', TRUE, TRUE,
                    'Rua das Flores, 123 - Capão Redondo, São Paulo/SP', ts, ts + INTERVAL '50 minutes')
            RETURNING id INTO pid;

            INSERT INTO pedido_item (pedido_id, prato_id, quantidade, preco_unitario)
            SELECT pid, p.id, 1 + ((d + n + p.id) % 2), p.preco_venda
            FROM prato p
            WHERE p.id = 1 + ((d * n) % 7) OR (p.id + d + n) % 4 = 0;

            UPDATE pedido SET valor_total = (SELECT COALESCE(SUM(quantidade * preco_unitario), 0)
                                             FROM pedido_item WHERE pedido_id = pid)
            WHERE id = pid;

            INSERT INTO pedido_status_historico (pedido_id, status, usuario_id, created_at) VALUES
                (pid, 'RECEBIDO',     4, ts),
                (pid, 'CONFIRMADO',   2, ts + INTERVAL '3 minutes'),
                (pid, 'EM_PREPARO',   3, ts + INTERVAL '5 minutes'),
                (pid, 'PRONTO',       3, ts + INTERVAL '30 minutes'),
                (pid, 'SAIU_ENTREGA', 2, ts + INTERVAL '33 minutes'),
                (pid, 'FINALIZADO',   2, ts + INTERVAL '50 minutes');
        END LOOP;
    END LOOP;
END $$;

-- Ajusta as sequências de identidade após inserts com id explícito
SELECT setval(pg_get_serial_sequence('usuario', 'id'),       (SELECT MAX(id) FROM usuario));
SELECT setval(pg_get_serial_sequence('categoria', 'id'),     (SELECT MAX(id) FROM categoria));
SELECT setval(pg_get_serial_sequence('ingrediente', 'id'),   (SELECT MAX(id) FROM ingrediente));
SELECT setval(pg_get_serial_sequence('prato', 'id'),         (SELECT MAX(id) FROM prato));
SELECT setval(pg_get_serial_sequence('ficha_tecnica', 'id'), (SELECT MAX(id) FROM ficha_tecnica));
SELECT setval(pg_get_serial_sequence('fornecedor', 'id'),    (SELECT MAX(id) FROM fornecedor));
