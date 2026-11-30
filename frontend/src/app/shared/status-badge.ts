import { Component, computed, input } from '@angular/core';
import { StatusPedido } from '../core/models';
import { STATUS_PEDIDO } from '../core/labels';

@Component({
  selector: 'app-status-badge',
  template: `<span class="badge rounded-pill text-bg-{{ info().cor }} status-badge">
    <i class="bi {{ info().icone }} me-1"></i>{{ info().label }}</span>`,
})
export class StatusBadge {
  readonly status = input.required<StatusPedido>();
  protected readonly info = computed(() => STATUS_PEDIDO[this.status()]);
}
