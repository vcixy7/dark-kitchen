-- Fotos próprias (geradas para o cardápio) dos pratos que ficaram sem foto na V5.
-- Os arquivos ficam no front-end (frontend/public/pratos/) e são servidos pela Vercel.
-- Só preenche se o prato ainda estiver sem foto: não sobrescreve uma foto que o admin já trocou.

UPDATE prato SET foto_url = 'https://dark-kitchen-two.vercel.app/pratos/strogonoff-de-frango.webp'
 WHERE id = 117 AND foto_url IS NULL;  -- Strogonoff de Frango

UPDATE prato SET foto_url = 'https://dark-kitchen-two.vercel.app/pratos/temaki-salmao.webp'
 WHERE id = 119 AND foto_url IS NULL;  -- Temaki de Salmão

UPDATE prato SET foto_url = 'https://dark-kitchen-two.vercel.app/pratos/calabresa-acebolada.webp'
 WHERE id = 126 AND foto_url IS NULL;  -- Calabresa Acebolada
