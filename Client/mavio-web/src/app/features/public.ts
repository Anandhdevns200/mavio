import { productDemos } from './product-demos';
import { TechnicalQuoteCarousel } from '../shared/technical-quote-carousel';
import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { api, apiError } from '../core/api';
import { BrandLogo } from '../shared/brand-logo';
import { processSteps, services } from './solutions-data';

@Component({
  imports: [BrandLogo, RouterLink, TechnicalQuoteCarousel],
  template: `
    <header class="public-intro">
      <div><app-brand-logo /><h1>About MAVIO Infotech</h1>
      <p>MAVIO Infotech is a founder-led technology company in Tamil Nadu, India. Anandhabalan founded MAVIO to build dependable software for everyday business operations.</p></div>
      <img src="/media/studio.webp" width="1536" height="1024" alt="Software architecture notes beside a laptop">
    </header>
    <section class="cards">
      <article><h2>Vision</h2><p>Make dependable business software accessible to growing teams.</p></article>
      <article><h2>Mission</h2><p>Build and maintain software that makes daily work easier.</p></article>
      <article><h2>Values</h2><p>Clear communication, careful engineering and accountability.</p></article>
    </section>
    <section class="public-section"><h2>Technology and delivery</h2><p>We use Angular, .NET, PostgreSQL, and Docker to build maintainable applications. We start with the people using the software and review working features with them throughout delivery.</p>
      <ol class="cards process-list">@for (step of steps; track step.name) { <li><h3>{{ step.name }}</h3><p>{{ step.description }}</p></li> }</ol>
      <p><a class="button" routerLink="/contact">Discuss your project</a></p>
    </section>
    <app-technical-quote-carousel placement="about" />
  `
})
export class About {
  protected readonly steps = processSteps;
}

export interface CatalogEntry { id: string; name: string; description: string; status?: string; }

@Component({
  imports: [RouterLink, TechnicalQuoteCarousel],
  template: `
    <header class="public-intro">
      <div><h1>{{ category === 'services' ? 'Services' : 'Products' }}</h1>
      <p>{{ category === 'services' ? 'Custom engineering, from application development to ongoing support.' : 'Explore MAVIO business tools and try the available interactive demos.' }}</p></div>
      <img [src]="category === 'services' ? '/media/studio.webp' : '/media/engineering.webp'" width="1536" height="1024" alt="">
    </header>
    @if (loading()) { <p role="status">Loading…</p> }
    @if (error()) { <p role="alert">{{ error() }}</p> }
    <section class="cards catalog-grid" [class.service-bento]="category === 'services'">
      @for (item of items(); track item.id) {
        <article class="catalog-card">
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 3 3 8l9 5 9-5-9-5ZM3 12l9 5 9-5M3 16l9 5 9-5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg>
          <h2><a [routerLink]="['/', category, item.id]">{{ item.name }}</a></h2><p>{{ item.description }}</p>
          @if (category === 'products' && demos[item.id]) { <span class="status-label">Live demo</span> } @else if (item.status) { <span class="status-label">{{ item.status }}</span> }
          @if (benefits.get(item.id); as benefit) { <p class="benefit">{{ benefit }}</p> }
          <a class="catalog-link" [routerLink]="['/', category, item.id]" [attr.aria-label]="'Explore ' + item.name">Explore {{ category === 'services' ? 'service' : 'product' }} <span aria-hidden="true">↗</span></a>
        </article>
      }
    </section>
    <app-technical-quote-carousel [placement]="category" />
  `
})
export class Catalog {
  protected readonly category: 'services' | 'products' = inject(ActivatedRoute).snapshot.data['catalog'];
  protected readonly items = signal<CatalogEntry[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly demos = productDemos;
  protected readonly benefits = new Map(services.map(item => [item.id, item.benefit]));

  constructor() {
    inject(HttpClient).get<CatalogEntry[]>(api + '/' + this.category)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: items => this.items.set(items),
        error: error => this.error.set(apiError(error, 'Could not load the catalog.'))
      });
  }
}
