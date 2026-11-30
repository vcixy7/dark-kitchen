import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  CardapioItem,
  Categoria,
  Compra,
  Cotacao,
  CriarPedidoRequest,
  CustoResponse,
  DashboardResumo,
  FichaRequest,
  FichaResponse,
  Fornecedor,
  FornecedorProduto,
  Ingrediente,
  Movimentacao,
  Page,
  Pedido,
  PedidoResumo,
  PedidoStatus,
  Perfil,
  Prato,
  PratoRequest,
  PrecoHistorico,
  Saldo,
  StatusPedido,
  TopPrato,
  Usuario,
  VendaDia,
} from './models';
import { SEM_LOADING, SILENCIAR_ERRO } from './interceptors';

type Params = Record<string, string | number | boolean | null | undefined | (string | number)[]>;

function toParams(p: Params = {}): HttpParams {
  let hp = new HttpParams();
  for (const [k, v] of Object.entries(p)) {
    if (v === null || v === undefined || v === '') continue;
    if (Array.isArray(v)) {
      v.forEach((x) => (hp = hp.append(k, String(x))));
    } else {
      hp = hp.set(k, String(v));
    }
  }
  return hp;
}

/** Cliente HTTP tipado para todos os endpoints da API. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  private get<T>(url: string, params?: Params, silencioso = false, semToast = false): Observable<T> {
    let context = new HttpContext();
    if (silencioso) context = context.set(SEM_LOADING, true);
    if (semToast) context = context.set(SILENCIAR_ERRO, true);
    return this.http.get<T>(`${this.base}${url}`, { params: toParams(params), context });
  }

  // ------------------------------------------------------------ público
  cardapio(params: { categoriaId?: number | null; busca?: string; page?: number; size?: number }) {
    // sem toast: a própria tela trata a falha (ex.: servidor gratuito acordando) e tenta de novo
    return this.get<Page<CardapioItem>>('/cardapio', { size: 100, ...params }, false, true);
  }
  cardapioDetalhe(id: number) {
    return this.get<CardapioItem>(`/cardapio/${id}`);
  }
  categoriasPublicas() {
    return this.get<Page<Categoria>>('/categorias', { size: 100 }, false, true);
  }

  // ------------------------------------------------------------ cliente
  criarPedido(req: CriarPedidoRequest) {
    return this.http.post<Pedido>(`${this.base}/pedidos`, req);
  }
  meusPedidos(page = 0, size = 10) {
    return this.get<Page<PedidoResumo>>('/pedidos/meus', { page, size });
  }
  meuPedido(id: number) {
    return this.get<Pedido>(`/pedidos/${id}`);
  }
  statusPedido(id: number, silencioso = false) {
    return this.get<PedidoStatus>(`/pedidos/${id}/status`, {}, silencioso);
  }
  cancelarMeuPedido(id: number, motivo: string) {
    return this.http.patch<Pedido>(`${this.base}/pedidos/${id}/cancelar`, { motivo });
  }

  // ------------------------------------------------------------ admin: pedidos
  pedidosAdmin(params: Params, silencioso = false) {
    return this.get<Page<PedidoResumo>>('/admin/pedidos', params, silencioso);
  }
  pedidoAdmin(id: number) {
    return this.get<Pedido>(`/admin/pedidos/${id}`);
  }
  alterarStatus(id: number, status: StatusPedido) {
    return this.http.patch<Pedido>(`${this.base}/admin/pedidos/${id}/status`, { status });
  }
  cancelarPedido(id: number, motivo: string) {
    return this.http.patch<Pedido>(`${this.base}/admin/pedidos/${id}/cancelar`, { motivo });
  }

  // ------------------------------------------------------------ admin: categorias
  categorias(params: Params = {}) {
    return this.get<Page<Categoria>>('/admin/categorias', { size: 100, ...params });
  }
  salvarCategoria(c: Partial<Categoria>, id?: number) {
    return id
      ? this.http.put<Categoria>(`${this.base}/admin/categorias/${id}`, c)
      : this.http.post<Categoria>(`${this.base}/admin/categorias`, c);
  }
  desativarCategoria(id: number) {
    return this.http.delete<void>(`${this.base}/admin/categorias/${id}`);
  }

  // ------------------------------------------------------------ admin: pratos / fichas
  pratos(params: Params) {
    return this.get<Page<Prato>>('/admin/pratos', params);
  }
  prato(id: number) {
    return this.get<Prato>(`/admin/pratos/${id}`);
  }
  salvarPrato(p: PratoRequest, id?: number) {
    return id
      ? this.http.put<Prato>(`${this.base}/admin/pratos/${id}`, p)
      : this.http.post<Prato>(`${this.base}/admin/pratos`, p);
  }
  desativarPrato(id: number) {
    return this.http.delete<void>(`${this.base}/admin/pratos/${id}`);
  }
  ficha(id: number) {
    return this.get<FichaResponse>(`/admin/pratos/${id}/ficha`);
  }
  salvarFicha(id: number, f: FichaRequest) {
    return this.http.put<FichaResponse>(`${this.base}/admin/pratos/${id}/ficha`, f);
  }
  custoPrato(id: number) {
    return this.get<CustoResponse>(`/admin/pratos/${id}/custo`);
  }
  simularCusto(req: { precoVenda: number | null; rendimento: number; itens: FichaRequest['itens'] }) {
    const context = new HttpContext().set(SEM_LOADING, true);
    return this.http.post<CustoResponse>(`${this.base}/admin/pratos/custo/simular`, req, { context });
  }

  // ------------------------------------------------------------ admin: ingredientes / estoque
  ingredientes(params: Params) {
    return this.get<Page<Ingrediente>>('/admin/ingredientes', params);
  }
  salvarIngrediente(i: Partial<Ingrediente>, id?: number) {
    return id
      ? this.http.put<Ingrediente>(`${this.base}/admin/ingredientes/${id}`, i)
      : this.http.post<Ingrediente>(`${this.base}/admin/ingredientes`, i);
  }
  desativarIngrediente(id: number) {
    return this.http.delete<void>(`${this.base}/admin/ingredientes/${id}`);
  }
  historicoPrecos(id: number) {
    return this.get<Page<PrecoHistorico>>(`/admin/ingredientes/${id}/historico-precos`, { size: 200 });
  }
  saldo(params: Params) {
    return this.get<Page<Saldo>>('/admin/estoque/saldo', params);
  }
  alertas(params: Params = {}) {
    return this.get<Page<Saldo>>('/admin/estoque/alertas', params);
  }
  totalAlertas() {
    return this.get<{ total: number }>('/admin/estoque/alertas/total', {}, true);
  }
  movimentacoes(params: Params) {
    return this.get<Page<Movimentacao>>('/admin/estoque/movimentacoes', params);
  }
  registrarMovimentacao(m: unknown) {
    return this.http.post<Movimentacao>(`${this.base}/admin/estoque/movimentacao`, m);
  }

  // ------------------------------------------------------------ admin: fornecedores / cotação / compras
  fornecedores(params: Params) {
    return this.get<Page<Fornecedor>>('/admin/fornecedores', params);
  }
  salvarFornecedor(f: unknown, id?: number) {
    return id
      ? this.http.put<Fornecedor>(`${this.base}/admin/fornecedores/${id}`, f)
      : this.http.post<Fornecedor>(`${this.base}/admin/fornecedores`, f);
  }
  desativarFornecedor(id: number) {
    return this.http.delete<void>(`${this.base}/admin/fornecedores/${id}`);
  }
  catalogo(fornecedorId: number) {
    return this.get<Page<FornecedorProduto>>(`/admin/fornecedores/${fornecedorId}/produtos`, { size: 200 });
  }
  salvarProduto(fornecedorId: number, p: unknown) {
    return this.http.post<FornecedorProduto>(`${this.base}/admin/fornecedores/${fornecedorId}/produtos`, p);
  }
  removerProduto(fornecedorId: number, produtoId: number) {
    return this.http.delete<void>(`${this.base}/admin/fornecedores/${fornecedorId}/produtos/${produtoId}`);
  }
  cotacao(ingredienteId: number) {
    return this.get<Cotacao>(`/admin/cotacao/${ingredienteId}`);
  }
  compras(params: Params) {
    return this.get<Page<Compra>>('/admin/compras', params);
  }
  compra(id: number) {
    return this.get<Compra>(`/admin/compras/${id}`);
  }
  salvarCompra(c: unknown, id?: number) {
    return id
      ? this.http.put<Compra>(`${this.base}/admin/compras/${id}`, c)
      : this.http.post<Compra>(`${this.base}/admin/compras`, c);
  }
  enviarCompra(id: number) {
    return this.http.patch<Compra>(`${this.base}/admin/compras/${id}/enviar`, {});
  }
  receberCompra(id: number, itens: { itemId: number; lote: string | null; validade: string | null }[]) {
    return this.http.post<Compra>(`${this.base}/admin/compras/${id}/receber`, { itens });
  }
  cancelarCompra(id: number) {
    return this.http.delete<void>(`${this.base}/admin/compras/${id}`);
  }

  // ------------------------------------------------------------ admin: dashboard
  dashboardResumo(data?: string) {
    return this.get<DashboardResumo>('/admin/dashboard/resumo', { data });
  }
  topPratos(inicio?: string, fim?: string, limite = 5) {
    return this.get<TopPrato[]>('/admin/dashboard/top-pratos', { inicio, fim, limite });
  }
  vendas(inicio?: string, fim?: string) {
    return this.get<VendaDia[]>('/admin/dashboard/vendas', { inicio, fim });
  }

  // ------------------------------------------------------------ admin: usuários
  usuarios(params: Params & { perfil?: Perfil | null }) {
    return this.get<Page<Usuario>>('/admin/usuarios', params);
  }
  salvarUsuario(u: unknown, id?: number) {
    return id
      ? this.http.put<Usuario>(`${this.base}/admin/usuarios/${id}`, u)
      : this.http.post<Usuario>(`${this.base}/admin/usuarios`, u);
  }
  desativarUsuario(id: number) {
    return this.http.delete<void>(`${this.base}/admin/usuarios/${id}`);
  }
}
