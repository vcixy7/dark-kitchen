import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/guards';

export const routes: Routes = [
  // ----------------------------------------------------------- área do cliente
  {
    path: '',
    loadComponent: () => import('./features/public/public-layout').then((m) => m.PublicLayout),
    children: [
      { path: '', loadComponent: () => import('./features/public/cardapio').then((m) => m.CardapioPage), title: 'Cardápio · FlashFood' },
      { path: 'carrinho', loadComponent: () => import('./features/public/carrinho').then((m) => m.CarrinhoPage), title: 'Carrinho · FlashFood' },
      { path: 'login', canActivate: [guestGuard], loadComponent: () => import('./features/public/login').then((m) => m.LoginPage), title: 'Entrar · FlashFood' },
      { path: 'cadastro', canActivate: [guestGuard], loadComponent: () => import('./features/public/cadastro').then((m) => m.CadastroPage), title: 'Criar conta · FlashFood' },
      {
        path: 'checkout',
        canActivate: [roleGuard],
        data: { roles: ['CLIENTE'] },
        loadComponent: () => import('./features/public/checkout').then((m) => m.CheckoutPage),
        title: 'Finalizar pedido · FlashFood',
      },
      {
        path: 'meus-pedidos',
        canActivate: [roleGuard],
        data: { roles: ['CLIENTE'] },
        loadComponent: () => import('./features/public/meus-pedidos').then((m) => m.MeusPedidosPage),
        title: 'Meus pedidos · FlashFood',
      },
      {
        path: 'pedido/:id',
        canActivate: [roleGuard],
        data: { roles: ['CLIENTE'] },
        loadComponent: () => import('./features/public/acompanhar-pedido').then((m) => m.AcompanharPedidoPage),
        title: 'Acompanhar pedido · FlashFood',
      },
      {
        path: 'minha-conta',
        canActivate: [authGuard],
        loadComponent: () => import('./features/public/minha-conta').then((m) => m.MinhaContaPage),
        title: 'Minha conta · FlashFood',
      },
    ],
  },

  // ----------------------------------------------------------- painel administrativo
  {
    path: 'admin',
    canActivate: [roleGuard],
    data: { roles: ['ADMIN', 'GERENTE', 'COZINHEIRO'] },
    loadComponent: () => import('./features/admin/admin-layout').then((m) => m.AdminLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'cozinha' },
      {
        path: 'dashboard',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'GERENTE'] },
        loadComponent: () => import('./features/admin/dashboard').then((m) => m.DashboardPage),
        title: 'Dashboard · FlashFood',
      },
      {
        path: 'cozinha',
        loadComponent: () => import('./features/admin/cozinha').then((m) => m.CozinhaPage),
        title: 'Cozinha · FlashFood',
      },
      {
        path: 'pedidos',
        loadComponent: () => import('./features/admin/pedidos').then((m) => m.PedidosPage),
        title: 'Pedidos · FlashFood',
      },
      {
        path: 'categorias',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'GERENTE'] },
        loadComponent: () => import('./features/admin/categorias').then((m) => m.CategoriasPage),
        title: 'Categorias · FlashFood',
      },
      {
        path: 'pratos',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'GERENTE'] },
        loadComponent: () => import('./features/admin/pratos').then((m) => m.PratosPage),
        title: 'Pratos · FlashFood',
      },
      {
        path: 'pratos/novo',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'GERENTE'] },
        loadComponent: () => import('./features/admin/prato-form').then((m) => m.PratoFormPage),
        title: 'Novo prato · FlashFood',
      },
      {
        path: 'pratos/:id',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'GERENTE'] },
        loadComponent: () => import('./features/admin/prato-form').then((m) => m.PratoFormPage),
        title: 'Editar prato · FlashFood',
      },
      {
        path: 'ingredientes',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'GERENTE'] },
        loadComponent: () => import('./features/admin/ingredientes').then((m) => m.IngredientesPage),
        title: 'Ingredientes · FlashFood',
      },
      {
        path: 'estoque',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'GERENTE'] },
        loadComponent: () => import('./features/admin/estoque').then((m) => m.EstoquePage),
        title: 'Estoque · FlashFood',
      },
      {
        path: 'fornecedores',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'GERENTE'] },
        loadComponent: () => import('./features/admin/fornecedores').then((m) => m.FornecedoresPage),
        title: 'Fornecedores · FlashFood',
      },
      {
        path: 'cotacao',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'GERENTE'] },
        loadComponent: () => import('./features/admin/cotacao').then((m) => m.CotacaoPage),
        title: 'Cotação · FlashFood',
      },
      {
        path: 'compras',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'GERENTE'] },
        loadComponent: () => import('./features/admin/compras').then((m) => m.ComprasPage),
        title: 'Compras · FlashFood',
      },
      {
        path: 'usuarios',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'] },
        loadComponent: () => import('./features/admin/usuarios').then((m) => m.UsuariosPage),
        title: 'Usuários · FlashFood',
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
