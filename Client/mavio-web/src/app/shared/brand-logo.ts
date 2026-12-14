import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-brand-logo',
  imports: [RouterLink],
  template: `
    <a class="brand" [class.brand-dark]="dark()" routerLink="/"
      [attr.aria-label]="tagline() ? 'MAVIO Infotech Engineering Possibilities, home' : 'MAVIO Infotech home'">
      <img src="/media/mavio-approved.svg" width="44" height="44" alt="">
      @if (!iconOnly()) {
        <span><strong>MAVIO<span class="brand-dot">.</span></strong><small>INFOTECH</small>
          @if (tagline()) { <small class="brand-tagline">Engineering Possibilities</small> }
        </span>
      }
    </a>
  `
})
export class BrandLogo {
  readonly dark = input(false);
  readonly iconOnly = input(false);
  readonly tagline = input(false);
}
