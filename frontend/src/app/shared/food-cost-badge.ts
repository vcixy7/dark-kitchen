import { DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { FaixaFoodCost } from '../core/models';

/** RF-013: verde (≤30%), amarelo (31–35%), vermelho (>35%). */
@Component({
  selector: 'app-food-cost',
  imports: [DecimalPipe],
  template: `
    @if (valor() !== null && valor() !== undefined) {
      <span class="badge fc-{{ (faixa() ?? 'VERDE').toLowerCase() }}" [title]="'Food cost ' + (faixa() ?? '')">
        {{ valor() | number: '1.1-1' }}%
      </span>
    } @else {
      <span class="text-body-secondary small">sem ficha</span>
    }
  `,
})
export class FoodCostBadge {
  readonly valor = input<number | null | undefined>(null);
  readonly faixa = input<FaixaFoodCost | null | undefined>(null);
}
