import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LoadingService } from './core/loading.service';
import { Toasts } from './shared/toasts';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Toasts],
  template: `
    @if (loading.ativo()) {
      <div class="ff-progress" role="progressbar" aria-label="Carregando"></div>
    }
    <router-outlet />
    <app-toasts />
  `,
})
export class App {
  protected readonly loading = inject(LoadingService);
}
