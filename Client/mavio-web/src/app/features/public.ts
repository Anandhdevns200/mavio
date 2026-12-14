import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { api, apiError } from '../core/api';

@Component({
  imports: [RouterLink],
  template: `
    <section class="hero">
      <h1>Engineering Possibilities</h1>
      <p>MAVIO Infotech builds custom applications and automates everyday business processes.</p>
      <a class="button" routerLink="/quotation">Discuss your project</a>
    </section>
    <section class="cards">
      <article><h2>Services</h2><p>Web applications, systems integration, cloud deployment and automation.</p>
        <a routerLink="/services">Explore services</a></article>
      <article><h2>Products</h2><p>Inventory, workflow and customer management products under development.</p>
        <a routerLink="/products">Explore products</a></article>
      <article><h2>Technology expertise</h2><p>Angular, .NET, PostgreSQL and cloud application delivery.</p></article>
      <article><h2>Why choose MAVIO</h2><p>Work directly with the team building your application from requirements through release and support.</p></article>
    </section>
  `
})
export class Home {}

@Component({
  template: `
    <h1>About MAVIO Infotech</h1>
    <p>MAVIO Infotech is a product and service company founded by Anandhabalan.</p>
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
    <h1>{{ category === 'services' ? 'Services' : 'Products' }}</h1>
    @if (loading()) { <p role="status">Loading…</p> }
    @if (error()) { <p role="alert">{{ error() }}</p> }
    <section class="cards">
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
