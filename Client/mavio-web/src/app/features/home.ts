import { TechnicalQuoteCarousel } from '../shared/technical-quote-carousel';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { industries, processSteps } from './solutions-data';

@Component({
  imports: [RouterLink, TechnicalQuoteCarousel],
  template: `
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">Engineering Possibilities</p>
        <h1>Engineering the future. <em>Transforming possibilities.</em></h1>
        <p>MAVIO Infotech builds scalable software and intelligent automation for growing businesses.</p>
        <div class="hero-actions">
          <a class="button" routerLink="/services">Explore Our Solutions</a>
          <a class="button button-outline" routerLink="/quotation">Discuss Your Project</a>
        </div>
      </div>
      <div class="hero-art"><img class="hero-image" src="/media/mavio-engineering-orbit.svg" width="480" height="390" alt="Interconnected application, data, API and cloud layers" fetchpriority="high"></div>
    </section>
    <section class="public-section home-section">
      <h2>What we build</h2>
      <div class="cards feature-grid">
        <article>
          <img class="feature-image" src="/media/studio.webp" width="1536" height="1024" loading="lazy" decoding="async" alt="Software planning notebook beside a laptop">
          <div class="feature-copy"><h3>Software services</h3><p>Web applications, systems integration, cloud deployment and automation.</p>
          <a routerLink="/services">Explore services <span aria-hidden="true">↗</span></a></div>
        </article>
        <article>
          <img class="feature-image feature-image-right" src="/media/engineering.webp" width="1536" height="1024" loading="lazy" decoding="async" alt="Server infrastructure and a software workstation">
          <div class="feature-copy"><h3>Products and live demos</h3><p>Tools for inventory, workflow approvals and customer management.</p>
          <a routerLink="/products">Explore products <span aria-hidden="true">↗</span></a></div>
        </article>
      </div>
    </section>
    <section class="public-section home-section"><h2>Industries we serve</h2>
      <div class="cards catalog-grid">
        @for (item of industryList; track item.name) { <article><h3>{{ item.name }}</h3><p>{{ item.challenge }}</p></article> }
      </div><p><a routerLink="/industries">Explore industries</a></p>
    </section>
    <section class="public-section home-section"><h2>Why choose MAVIO</h2>
      <p>Work directly with the people designing and building your software. We agree on requirements up front and review progress through working increments.</p>
      <h2>How we work</h2><ol class="cards process-list">
        @for (step of steps; track step.name) { <li><h3>{{ step.name }}</h3><p>{{ step.description }}</p></li> }
      </ol>
    </section>
    <section class="public-section home-section"><h2>Frequently asked questions</h2>
      <details><summary>What should I include in my enquiry?</summary><p>Tell us which process you want to improve, who uses it, and any timing or budget constraints.</p></details>
      <details><summary>Can you improve an existing application?</summary><p>Yes. We can review an existing system and identify which integrations or changes would have the greatest impact.</p></details>
      <details><summary>Can I try a MAVIO product?</summary><p>Launch the Inventory, Flow, or Connect demo from its product page. You can also register interest to discuss your requirements.</p></details>
    </section>
    <section class="insight-strip">
      <div><h2>Technology insights</h2><p>Release notes and practical takeaways about the tools we use.</p></div>
      <a class="button" routerLink="/insights">Read the blog</a>
    </section>
    @defer (on viewport) {
      <app-technical-quote-carousel placement="home" />
    } @placeholder {
      <div aria-hidden="true" style="min-height: 28rem"></div>
    }
    <section class="closing-cta"><h2>Have a project in mind?</h2><a class="button" routerLink="/quotation">Get a Quote</a></section>
  `
})
export class Home {
  protected readonly industryList = industries;
  protected readonly steps = processSteps;
}
