import { Directive, ElementRef, HostListener, inject } from '@angular/core';

/** Troca imagens quebradas por um placeholder neutro. */
@Directive({ selector: 'img[appFallback]' })
export class ImgFallback {
  private readonly el = inject(ElementRef<HTMLImageElement>);
  private aplicado = false;

  @HostListener('error')
  onError(): void {
    if (this.aplicado) return;
    this.aplicado = true;
    this.el.nativeElement.src =
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260">' +
          '<rect width="400" height="260" fill="#fde8ea"/><text x="50%" y="54%" font-size="64" text-anchor="middle">🍽️</text></svg>',
      );
  }
}
