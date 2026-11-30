// Tipos espelhando os DTOs da API Spring Boot.

export type Perfil = 'ADMIN' | 'GERENTE' | 'COZINHEIRO' | 'CLIENTE';
export type Status = 'ATIVO' | 'INATIVO';
export type StatusPrato = 'ATIVO' | 'INATIVO' | 'PAUSADO';
export type Unidade = 'G' | 'KG' | 'ML' | 'L' | 'UN';
export type StatusPedido =
  | 'RECEBIDO'
  | 'CONFIRMADO'
  | 'EM_PREPARO'
  | 'PRONTO'
  | 'SAIU_ENTREGA'
  | 'FINALIZADO'
  | 'CANCELADO';
export type StatusCompra = 'RASCUNHO' | 'ENVIADO' | 'RECEBIDO' | 'CANCELADO';
export type TipoMovimentacao = 'ENTRADA' | 'SAIDA' | 'ESTORNO';
export type MotivoMovimentacao =
  | 'COMPRA'
  | 'VENDA'
  | 'DESPERDICIO'
  | 'VENCIMENTO'
  | 'QUEBRA'
  | 'USO_INTERNO'
  | 'AJUSTE'
  | 'ESTORNO';
export type FormaPagamento = 'PIX' | 'CARTAO' | 'DINHEIRO';
export type FaixaFoodCost = 'VERDE' | 'AMARELO' | 'VERMELHO';

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface ApiError {
  status: number;
  erro: string;
  mensagem: string;
  caminho: string;
  detalhes: string[];
}

// ---------------------------------------------------------------- auth / usuários
export interface Usuario {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
  telefone: string | null;
  endereco: string | null;
  status: Status;
  createdAt: string;
}

export interface TokenResponse {
  token: string;
  tipo: string;
  expiraEm: string;
  expiraEmSegundos: number;
  usuario: Usuario;
}

// ---------------------------------------------------------------- cardápio
export interface Categoria {
  id: number;
  nome: string;
  descricao: string | null;
  ordem: number;
  status: Status;
}

export interface CardapioItem {
  id: number;
  nome: string;
  descricao: string | null;
  fotoUrl: string | null;
  precoVenda: number;
  tempoPreparoMin: number;
  categoriaId: number;
  categoriaNome: string;
}

export interface Prato {
  id: number;
  categoriaId: number;
  categoriaNome: string;
  nome: string;
  descricao: string | null;
  fotoUrl: string | null;
  precoVenda: number;
  tempoPreparoMin: number;
  status: StatusPrato;
  custo: number | null;
  foodCost: number | null;
  faixaFoodCost: FaixaFoodCost | null;
  possuiFicha: boolean;
}

export interface FichaItemRequest {
  ingredienteId: number;
  quantidade: number;
  unidade: Unidade;
  fatorCorrecao: number;
}

export interface FichaRequest {
  rendimento: number;
  modoPreparo: string | null;
  itens: FichaItemRequest[];
}

export interface PratoRequest {
  categoriaId: number;
  nome: string;
  descricao: string | null;
  fotoUrl: string | null;
  precoVenda: number;
  tempoPreparoMin: number;
  status: StatusPrato;
  ficha?: FichaRequest | null;
}

export interface ItemCusto {
  ingredienteId: number;
  ingredienteNome: string;
  quantidade: number;
  unidade: Unidade;
  fatorCorrecao: number;
  custoUnitario: number;
  unidadeCusto: Unidade;
  custo: number;
}

export interface CustoResponse {
  pratoId: number | null;
  precoVenda: number | null;
  rendimento: number;
  custoTotal: number;
  custoPorcao: number;
  foodCost: number | null;
  faixa: FaixaFoodCost | null;
  alerta: string | null;
  itens: ItemCusto[];
}

export interface FichaItemResponse {
  id: number;
  ingredienteId: number;
  ingredienteNome: string;
  ingredienteSku: string;
  quantidade: number;
  unidade: Unidade;
  fatorCorrecao: number;
}

export interface FichaResponse {
  id: number;
  pratoId: number;
  rendimento: number;
  modoPreparo: string | null;
  itens: FichaItemResponse[];
  custo: CustoResponse;
}

// ---------------------------------------------------------------- pedidos
export interface PedidoItemRequest {
  pratoId: number;
  quantidade: number;
  observacoes?: string | null;
}

export interface CriarPedidoRequest {
  itens: PedidoItemRequest[];
  enderecoEntrega?: string | null;
  observacoes?: string | null;
  formaPagamento: FormaPagamento;
}

export interface PedidoItem {
  id: number;
  pratoId: number;
  pratoNome: string;
  fotoUrl: string | null;
  quantidade: number;
  precoUnitario: number;
  subtotal: number;
  observacoes: string | null;
}

export interface PedidoHistorico {
  status: StatusPedido;
  data: string;
  responsavel: string | null;
}

export interface Pedido {
  id: number;
  status: StatusPedido;
  canal: string;
  valorTotal: number;
  formaPagamento: FormaPagamento;
  pago: boolean;
  enderecoEntrega: string;
  observacoes: string | null;
  motivoCancelamento: string | null;
  createdAt: string;
  updatedAt: string;
  clienteId: number;
  clienteNome: string;
  clienteTelefone: string | null;
  itens: PedidoItem[];
  historico: PedidoHistorico[];
  proximosStatus: StatusPedido[];
  podeCancelar: boolean;
}

export interface PedidoResumo {
  id: number;
  status: StatusPedido;
  canal: string;
  valorTotal: number;
  createdAt: string;
  updatedAt: string;
  clienteNome: string;
  quantidadeItens: number;
  itensResumo: string;
}

export interface PedidoStatus {
  id: number;
  status: StatusPedido;
  atualizadoEm: string;
  historico: PedidoHistorico[];
}

// ---------------------------------------------------------------- estoque
export interface Ingrediente {
  id: number;
  nome: string;
  sku: string;
  unidadePadrao: Unidade;
  estoqueMinimo: number;
  custoUnitario: number;
  status: Status;
  saldo: number;
}

export interface Saldo {
  ingredienteId: number;
  nome: string;
  sku: string;
  unidade: Unidade;
  saldo: number;
  estoqueMinimo: number;
  custoUnitario: number;
  valorEstoque: number;
  abaixoMinimo: boolean;
}

export interface Movimentacao {
  id: number;
  ingredienteId: number;
  ingredienteNome: string;
  unidade: Unidade;
  tipo: TipoMovimentacao;
  quantidade: number;
  motivo: MotivoMovimentacao;
  lote: string | null;
  validade: string | null;
  custoUnitario: number | null;
  observacao: string | null;
  pedidoId: number | null;
  pedidoCompraId: number | null;
  usuarioNome: string | null;
  createdAt: string;
}

// ---------------------------------------------------------------- fornecedores / compras
export interface Fornecedor {
  id: number;
  razaoSocial: string;
  cnpj: string;
  cnpjFormatado: string;
  telefone: string | null;
  email: string | null;
  categoriasProdutos: string | null;
  status: Status;
  createdAt: string;
}

export interface FornecedorProduto {
  id: number;
  fornecedorId: number;
  fornecedorNome: string;
  ingredienteId: number;
  ingredienteNome: string;
  unidadePadrao: Unidade;
  preco: number;
  unidadeVenda: Unidade;
  precoPorUnidadePadrao: number;
  prazoEntregaDias: number;
}

export interface Cotacao {
  ingredienteId: number;
  ingredienteNome: string;
  unidadePadrao: Unidade;
  custoAtual: number;
  ofertas: FornecedorProduto[];
}

export interface PrecoHistorico {
  id: number;
  fornecedorId: number;
  fornecedorNome: string;
  preco: number;
  origem: string;
  createdAt: string;
}

export interface CompraItem {
  id: number;
  ingredienteId: number;
  ingredienteNome: string;
  unidade: Unidade;
  quantidade: number;
  precoUnitario: number;
  subtotal: number;
}

export interface Compra {
  id: number;
  fornecedorId: number;
  fornecedorNome: string;
  status: StatusCompra;
  valorTotal: number;
  observacoes: string | null;
  usuarioNome: string;
  recebidoEm: string | null;
  createdAt: string;
  itens: CompraItem[];
}

// ---------------------------------------------------------------- dashboard
export interface DashboardResumo {
  data: string;
  faturamento: number;
  totalPedidos: number;
  ticketMedio: number;
  foodCostMedio: number | null;
  pedidosEmAndamento: number;
  cancelados: number;
  alertasEstoque: number;
}

export interface TopPrato {
  pratoId: number;
  nome: string;
  quantidade: number;
  faturamento: number;
}

export interface VendaDia {
  data: string;
  faturamento: number;
  pedidos: number;
}
