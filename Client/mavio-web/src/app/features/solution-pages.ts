import { productDemos } from './product-demos';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BrandLogo } from '../shared/brand-logo';
import { industries, processSteps, products, services } from './solutions-data';

@Component({
  imports: [RouterLink, BrandLogo],
  template: `
    @if (solution; as item) {
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a routerLink="/">Home</a> /
        <a [routerLink]="product ? '/products' : '/services'">{{ product ? 'Products' : 'Services' }}</a> / <span>{{ item.name }}</span></nav>
      <header class="public-intro">
        <div>@if (demo; as live) { <p class="eyebrow">Interactive product demo</p> }
          @else if (product) { <p class="eyebrow">Concept · Under development</p> }
          <h1>{{ item.name }}</h1>
          @if (demo; as live) {
            <p class="product-tagline">{{ live.tagline }}</p>
            <p>{{ live.intro }}</p>
            <a class="button product-demo-link" [href]="live.url">Launch Live Demo</a>
          } @else { <p>{{ item.benefit }}</p> }
          <a class="button" routerLink="/quotation" [queryParams]="{ selection: item.name }">{{ product ? 'Register interest' : 'Request a quotation' }}</a>
        </div>
        @if (demo; as live) {
          <img class="product-demo-shot" [src]="live.dashboard" width="1440" height="900" [alt]="item.name + ' dashboard with fictional demo data'">
        } @else if (product) {
          <div class="product-concept" [attr.data-product]="item.id">
            <strong>{{ item.name }}</strong><p>Illustrative dashboard concept</p>
            @for (capability of item.capabilities; track capability) { <span>{{ capability }}</span> }
          </div>
        } @else {
          <img src="/media/mavio-architecture.svg" width="480" height="390" alt="" />
        }
      </header>
      <section class="public-section cards">
        <article><h2>Business challenge</h2><p>{{ item.challenge }}</p></article>
        <article><h2>{{ product && !demo ? 'Proposed features' : 'Key capabilities' }}</h2><ul>
          @for (capability of demo?.features ?? item.capabilities; track capability) { <li>{{ capability }}</li> }
        </ul></article>
        <article><h2>Who it serves</h2><p>{{ item.audience }}.</p>
          @if (!product) { <h3>Technology</h3><p>{{ item.stack }}</p> }
        </article>
      </section>
      @if (demo; as live) {
        <section class="public-section product-demo-preview">
          <div>
            <h2>Business benefits</h2>
            <ul>@for (benefit of live.benefits; track benefit) { <li>{{ benefit }}</li> }</ul>
            <p><strong>Built with</strong> Angular, ASP.NET Core, PostgreSQL and Docker.</p>
          </div>
          <figure><img [src]="live.feature" [alt]="live.featureAlt" width="1440" height="900" loading="lazy" decoding="async">
            <figcaption>Screen from the public demo</figcaption></figure>
        </section>
      }
      @if (!product) {
        <section class="public-section"><h2>How we deliver</h2><ol class="cards process-list">
          @for (step of steps; track step.name) { <li><h3>{{ step.name }}</h3><p>{{ step.description }}</p></li> }
        </ol></section>
      }
      <section class="public-section"><h2>Frequently asked questions</h2>
        @if (product) {
          <details><summary>Is this product available?</summary>
            @if (demo) { <p>Try the interactive demo with fictional data. No registration is required, and workspace changes are temporary.</p> }
            @else { <p>It is under development. Register interest to tell us which workflows you need.</p> }
          </details>
          <details><summary>Does registering interest commit me to a purchase?</summary><p>It sends an enquiry to MAVIO so we can follow up about your needs.</p></details>
        } @else {
          <details><summary>Can you work with our existing software?</summary><p>We review the tools, interfaces, and data you already use during discovery.</p></details>
          <details><summary>How do I get an estimate?</summary><p>Send your requirements, expected outcomes, and timeline using the quotation form.</p></details>
        }
      </section>
    } @else {
      <section class="panel not-found"><app-brand-logo /><h1>Page not found</h1><a class="button" routerLink="/">Go to homepage</a></section>
    }
  `
})
export class SolutionPage {
  private readonly route = inject(ActivatedRoute).snapshot;
  protected readonly product = this.route.data['product'] === true;
  protected readonly solution = (this.product ? products : services).find(item => item.id === this.route.data['id']);
  protected readonly demo = this.product && this.solution ? productDemos[this.solution.id] : undefined;
  protected readonly steps = processSteps;
}

@Component({
  imports: [RouterLink],
  template: `
    <header class="public-intro"><div><h1>Industries</h1><p>Explore how software can address everyday challenges in your industry.</p></div>
      <img src="/media/studio.webp" width="1536" height="1024" alt=""></header>
    <section class="cards catalog-grid" aria-label="Industries">
      @for (item of items; track item.name) {
        <article><h2>{{ item.name }}</h2><p>{{ item.challenge }}</p><a [routerLink]="['/services', item.service]">Explore the related service</a></article>
      }
    </section>
  `
})
export class Industries {
  protected readonly items = industries;
}

@Component({
  selector: 'app-not-found',
  imports: [BrandLogo, RouterLink],
  template: `<section class="panel not-found"><app-brand-logo /><h1>Page not found</h1>
    <p>Check the address or return to the MAVIO homepage.</p><a class="button" routerLink="/">Go to homepage</a></section>`
})
export class NotFound {}

const policies = {
  privacy: { title: 'Privacy notice', text: 'MAVIO receives the contact information and project details you submit. We use them to review your request and respond. Enquiry records are accessible to authorized staff. Use the contact form to ask about information associated with your enquiry.' },
  terms: { title: 'Website terms', text: 'The website describes MAVIO services and product concepts. Submitting a form starts a conversation. Project scope, pricing, and delivery terms are agreed separately.' },
  cookies: { title: 'Cookie information', text: 'The administrator portal uses session and anti-forgery cookies for authentication and request protection.' }
};

@Component({
  template: `<article class="panel policy-page"><h1>{{ policy.title }}</h1><p>{{ policy.text }}</p></article>`
})
export class PolicyPage {
  protected readonly policy = policies[inject(ActivatedRoute).snapshot.data['policy'] as keyof typeof policies];
}
