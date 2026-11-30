import { computed, Injectable, signal } from '@angular/core';
import { CardapioItem } from './models';
import { storage } from './storage';

export interface ItemCarrinho {
  /** chave = prato + observação: o mesmo prato com observações diferentes vira outra linha */
  chave: string;
  pratoId: number;
  nome: string;
  fotoUrl: string | null;
  precoUnitario: number;
  quantidade: number;
  observacoes: string;
}

const KEY = 'flashfood.carrinho';
export const MAX_QTD = 50;

/** RF-003: carrinho local (signal + localStorage). */
@Injectable({ providedIn: 'root' })
export class CarrinhoService {
  private readonly _itens = signal<ItemCarrinho[]>(this.carregar());

  readonly itens = this._itens.asReadonly();
  readonly quantidadeTotal = computed(() => this._itens().reduce((s, i) => s + i.quantidade, 0));
  readonly total = computed(() =>
    this._itens().reduce((s, i) => s + Math.round(i.precoUnitario * 100) * i.quantidade, 0) / 100,
  );
  readonly vazio = computed(() => this._itens().length === 0);

  adicionar(prato: CardapioItem, quantidade: number, observacoes: string): void {
    const obs = (observacoes ?? '').trim().slice(0, 255);
    const chave = `${prato.id}|${obs.toLowerCase()}`;
    const qtd = this.limitar(quantidade);
    this._itens.update((itens) => {
      const existente = itens.find((i) => i.chave === chave);
      if (existente) {
        return itens.map((i) =>
          i.chave === chave ? { ...i, quantidade: this.limitar(i.quantidade + qtd), precoUnitario: prato.precoVenda } : i,
        );
      }
      return [
        ...itens,
        {
          chave,
          pratoId: prato.id,
          nome: prato.nome,
          fotoUrl: prato.fotoUrl,
          precoUnitario: prato.precoVenda,
          quantidade: qtd,
          observacoes: obs,
        },
      ];
    });
    this.salvar();
  }

  alterarQuantidade(chave: string, quantidade: number): void {
    if (quantidade <= 0) {
      this.remover(chave);
      return;
    }
    this._itens.update((itens) =>
      itens.map((i) => (i.chave === chave ? { ...i, quantidade: this.limitar(quantidade) } : i)),
    );
    this.salvar();
  }

  remover(chave: string): void {
    this._itens.update((itens) => itens.filter((i) => i.chave !== chave));
    this.salvar();
  }

  limpar(): void {
    this._itens.set([]);
    this.salvar();
  }

  private limitar(q: number): number {
    return Math.max(1, Math.min(MAX_QTD, Math.floor(Number(q) || 1)));
  }

  private salvar(): void {
    storage.set(KEY, this._itens());
  }

  private carregar(): ItemCarrinho[] {
    const itens = storage.get<ItemCarrinho[]>(KEY);
    if (!Array.isArray(itens)) return [];
    // sanitiza dados vindos do storage (podem ter sido adulterados)
    return itens
      .filter((i) => i && Number.isInteger(i.pratoId) && typeof i.nome === 'string')
      .map((i) => ({
        ...i,
        quantidade: this.limitar(i.quantidade),
        precoUnitario: Number(i.precoUnitario) || 0,
        observacoes: String(i.observacoes ?? '').slice(0, 255),
      }));
  }
}
