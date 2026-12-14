import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { api, apiError } from '../core/api';
import { BrandLogo } from '../shared/brand-logo';
import { industries, processSteps } from './solutions-data';

@Component({
  imports: [RouterLink],
  template: `
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">Software development &amp; automation</p>
        <h1>Engineering <em>Possibilities.</em></h1>
        <p>We build reliable digital solutions that simplify businesses and accelerate growth.</p>
        <div class="hero-actions">
          <a class="button" routerLink="/quotation">Start Your Project</a>
          <a class="button button-outline" routerLink="/services">Explore Our Solutions</a>
        </div>
      </div>
      <div class="hero-art"><img class="hero-image" src="/media/mavio-architecture.svg" width="480" height="390" alt="Interconnected application, data, API and cloud layers" fetchpriority="high"></div>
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
    <section class="public-section"><h2>Industries we serve</h2>
      <div class="cards catalog-grid">
        @for (item of industryList; track item.name) { <article><h3>{{ item.name }}</h3><p>{{ item.challenge }}</p></article> }
      </div><p><a routerLink="/industries">Explore industries</a></p>
    </section>
    <section class="public-section"><h2>Why choose MAVIO</h2>
      <p>Work directly with the people designing and building your software. We agree on requirements up front and review progress through working increments.</p>
      <h2>How we work</h2><ol class="cards process-list">
        @for (step of steps; track step.name) { <li><h3>{{ step.name }}</h3><p>{{ step.description }}</p></li> }
      </ol>
    </section>
    <section class="public-section"><h2>Frequently asked questions</h2>
      <details><summary>What should I include in my enquiry?</summary><p>Tell us which process you want to improve, who uses it, and any timing or budget constraints.</p></details>
      <details><summary>Can you improve an existing application?</summary><p>Yes. We can review an existing system and identify which integrations or changes would have the greatest impact.</p></details>
      <details><summary>Can I try a MAVIO product?</summary><p>Our products are under development. Register interest on the relevant product page to share what you need.</p></details>
    </section>
    <section class="insight-strip">
      <div><h2>Technology insights</h2><p>Release notes and practical takeaways about the tools we use.</p></div>
      <a class="button" routerLink="/insights">Read the blog</a>
    </section>
    <section class="closing-cta"><h2>Have a project in mind?</h2><a class="button" routerLink="/quotation">Get a Quote</a></section>
  `
})
export class Home {
  protected readonly industryList = industries;
  protected readonly steps = processSteps;
}

@Component({
  imports: [BrandLogo, RouterLink],
  template: `
    <header class="public-intro">
      <div><app-brand-logo /><h1>About MAVIO Infotech</h1>
      <p>MAVIO Infotech is a founder-led technology company in Tamil Nadu, India. Anandhabalan founded MAVIO to build dependable software for everyday business operations.</p></div>
      <img src="/media/studio.jpg" width="1536" height="1024" alt="Software architecture notes beside a laptop">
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
  `
})
export class About {
  protected readonly steps = processSteps;
}

export interface CatalogEntry { id: string; name: string; description: string; status?: string; }

@Component({
  imports: [RouterLink],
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
        <article><h2><a [routerLink]="['/', category, item.id]">{{ item.name }}</a></h2><p>{{ item.description }}</p>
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
