import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { api, apiError } from '../core/api';

@Component({
  imports: [RouterLink],
  template: `
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">Software development &amp; automation</p>
        <h1>Engineering<br>Possibilities</h1>
        <p>Custom applications, connected systems, and simpler workflows for growing teams.</p>
        <div class="hero-actions">
          <a class="button" routerLink="/quotation">Discuss your project</a>
          <a class="button button-outline" routerLink="/services">Explore services</a>
        </div>
      </div>
      <img class="hero-image" src="/media/engineering.jpg" width="1536" height="1024" alt="Teal-lit software workstation and server racks" fetchpriority="high">
    </section>
    <section class="stack-strip" aria-label="Technology stack">
      <span>Our technology stack</span><strong>Angular</strong><strong>ASP.NET Core</strong><strong>PostgreSQL</strong><strong>Docker</strong>
    </section>
    <section class="public-section">
      <h2>What we build</h2>
      <div class="cards feature-grid">
        <article>
          <img class="feature-image" src="/media/studio.jpg" width="1536" height="1024" loading="lazy" alt="Software planning notebook beside a laptop">
          <div class="feature-copy"><h3>Software services</h3><p>Web applications, systems integration, cloud deployment and automation.</p>
          <a routerLink="/services">Explore services <span aria-hidden="true">↗</span></a></div>
        </article>
        <article>
          <img class="feature-image feature-image-right" src="/media/engineering.jpg" width="1536" height="1024" loading="lazy" alt="Server infrastructure and a software workstation">
          <div class="feature-copy"><h3>Products in development</h3><p>Tools for inventory, workflow approvals and customer management.</p>
          <a routerLink="/products">Explore products <span aria-hidden="true">↗</span></a></div>
        </article>
      </div>
    </section>
    <section class="insight-strip">
      <div><h2>Technology insights</h2><p>Release notes and practical takeaways about the tools we use.</p></div>
      <a class="button" routerLink="/insights">Read the blog</a>
    </section>
  `
})
export class Home {}

@Component({
  template: `
    <header class="public-intro">
      <div><h1>About MAVIO Infotech</h1>
      <p>MAVIO Infotech is a product and service company founded by Anandhabalan.</p></div>
      <img src="/media/studio.jpg" width="1536" height="1024" alt="Software architecture notes beside a laptop">
    </header>
    <section class="cards">
      <article><h2>Vision</h2><p>Make dependable business software accessible to growing teams.</p></article>
      <article><h2>Mission</h2><p>Build and maintain software that makes daily work easier.</p></article>
      <article><h2>Values</h2><p>Clear communication, careful engineering and accountability.</p></article>
    </section>
  `
})
export class About {}

export interface CatalogEntry { id: string; name: string; description: string; status?: string; }

@Component({
  template: `
    <header class="public-intro">
      <div><h1>{{ category === 'services' ? 'Services' : 'Products' }}</h1>
      <p>{{ category === 'services' ? 'Custom engineering, from application development to ongoing support.' : 'See the business tools currently in development at MAVIO.' }}</p></div>
      <img [src]="category === 'services' ? '/media/studio.jpg' : '/media/engineering.jpg'" width="1536" height="1024" alt="">
    </header>
    @if (loading()) { <p role="status">Loading…</p> }
    @if (error()) { <p role="alert">{{ error() }}</p> }
    <section class="cards catalog-grid">
      @for (item of items(); track item.id) {
        <article><h2>{{ item.name }}</h2><p>{{ item.description }}</p>
          @if (item.status) { <p>{{ item.status }}</p> }
        </article>
      }
    </section>
  `
})
export class Catalog {
  protected readonly category: 'services' | 'products' = inject(ActivatedRoute).snapshot.data['catalog'];
  protected readonly items = signal<CatalogEntry[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  constructor() {
    inject(HttpClient).get<CatalogEntry[]>(api + '/' + this.category)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: items => this.items.set(items),
        error: error => this.error.set(apiError(error, 'Could not load the catalog.'))
      });
  }
}
