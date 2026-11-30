import { FaixaFoodCost, MotivoMovimentacao, StatusCompra, StatusPedido, StatusPrato } from './models';

export const STATUS_PEDIDO: Record<StatusPedido, { label: string; cor: string; icone: string }> = {
  RECEBIDO: { label: 'Recebido', cor: 'secondary', icone: 'bi-inbox' },
  CONFIRMADO: { label: 'Confirmado', cor: 'info', icone: 'bi-check2-circle' },
  EM_PREPARO: { label: 'Em preparo', cor: 'warning', icone: 'bi-fire' },
  PRONTO: { label: 'Pronto', cor: 'primary', icone: 'bi-bag-check' },
  SAIU_ENTREGA: { label: 'Saiu p/ entrega', cor: 'purple', icone: 'bi-bicycle' },
  FINALIZADO: { label: 'Finalizado', cor: 'success', icone: 'bi-check-all' },
  CANCELADO: { label: 'Cancelado', cor: 'danger', icone: 'bi-x-circle' },
};

/** Timeline exibida ao cliente (RF-007). */
export const FLUXO_CLIENTE: StatusPedido[] = ['RECEBIDO', 'CONFIRMADO', 'EM_PREPARO', 'PRONTO', 'SAIU_ENTREGA'];
export const FLUXO_COMPLETO: StatusPedido[] = [...FLUXO_CLIENTE, 'FINALIZADO'];

export const ACAO_STATUS: Partial<Record<StatusPedido, string>> = {
  CONFIRMADO: 'Confirmar pedido',
  EM_PREPARO: 'Iniciar preparo',
  PRONTO: 'Marcar como pronto',
  SAIU_ENTREGA: 'Saiu para entrega',
  FINALIZADO: 'Finalizar',
};

export const STATUS_PRATO: Record<StatusPrato, string> = {
  ATIVO: 'success',
  PAUSADO: 'warning',
  INATIVO: 'secondary',
};

export const STATUS_COMPRA: Record<StatusCompra, string> = {
  RASCUNHO: 'secondary',
  ENVIADO: 'info',
  RECEBIDO: 'success',
  CANCELADO: 'danger',
};

export const FAIXA_FOOD_COST: Record<FaixaFoodCost, { cor: string; label: string }> = {
  VERDE: { cor: 'success', label: '≤ 30%' },
  AMARELO: { cor: 'warning', label: '31–35%' },
  VERMELHO: { cor: 'danger', label: '> 35%' },
};

export const MOTIVOS_PERDA: { valor: MotivoMovimentacao; label: string }[] = [
  { valor: 'DESPERDICIO', label: 'Desperdício' },
  { valor: 'VENCIMENTO', label: 'Vencimento' },
  { valor: 'QUEBRA', label: 'Quebra' },
  { valor: 'USO_INTERNO', label: 'Uso interno' },
];

export const MOTIVO_LABEL: Record<MotivoMovimentacao, string> = {
  COMPRA: 'Compra',
  VENDA: 'Venda',
  DESPERDICIO: 'Desperdício',
  VENCIMENTO: 'Vencimento',
  QUEBRA: 'Quebra',
  USO_INTERNO: 'Uso interno',
  AJUSTE: 'Ajuste',
  ESTORNO: 'Estorno',
};

export const UNIDADES = ['G', 'KG', 'ML', 'L', 'UN'] as const;

export const UNIDADES_COMPATIVEIS: Record<string, string[]> = {
  G: ['G', 'KG'],
  KG: ['G', 'KG'],
  ML: ['ML', 'L'],
  L: ['ML', 'L'],
  UN: ['UN'],
};
