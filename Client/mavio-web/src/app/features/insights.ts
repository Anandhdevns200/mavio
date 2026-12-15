import { TechnicalQuoteCarousel } from '../shared/technical-quote-carousel';
import { Component } from '@angular/core';

@Component({
  imports: [TechnicalQuoteCarousel],
  template: `
    <header class="public-intro">
      <div>
        <h1>Technology insights</h1>
        <p>Updates from the projects behind our applications, with a practical takeaway for each release.</p>
      </div>
      <img src="/media/studio.webp" width="1536" height="1024" alt="">
    </header>
    <section class="cards insight-grid" aria-label="Articles">
      @for (article of articles; track article.title) {
        <article>
          <p class="eyebrow">{{ article.technology }} · <time [attr.datetime]="article.date">{{ article.label }}</time></p>
          <h2>{{ article.title }}</h2>
          <p>{{ article.summary }}</p>
          <details>
            <summary>Read the takeaway</summary>
            <p>{{ article.takeaway }}</p>
          </details>
          <a [href]="article.source">Read the official release notes <span aria-hidden="true">↗</span></a>
        </article>
      }
    </section>
    <app-technical-quote-carousel placement="technology" />
  `
})
export class Insights {
  protected readonly articles = [
    {
      technology: 'PostgreSQL',
      date: '2026-11-12',
      label: 'November 2026',
      title: 'PostgreSQL 17.12 is available',
      summary: 'The PostgreSQL project shipped a maintenance update for the supported 17 series.',
      takeaway: 'For a business application, a minor database upgrade is a chance to rehearse backup and restore, then verify enquiry creation and the reporting queries against a test database.',
      source: 'https://www.postgresql.org/about/news/postgresql-187-1712-1616-1520-1425-and-19-rc-2-released-3442/'
    },
    {
      technology: 'Angular',
      date: '2025-11-19',
      label: 'November 2025',
      title: 'Angular 21 makes zoneless the default',
      summary: 'New Angular 21 applications start without Zone.js by default. The release also introduced experimental Signal Forms.',
      takeaway: 'Signals are useful for small pieces of page state, like a search result or an in-progress submission. For critical forms, evaluate experimental APIs separately from the stable form components already in use.',
      source: 'https://blog.angular.dev/announcing-angular-v21-57946c34f14b'
    },
    {
      technology: '.NET',
      date: '2025-11-11',
      label: 'November 2025',
      title: '.NET 10 gives APIs an LTS baseline',
      summary: 'Microsoft released .NET 10 as a long-term support release, with updates across the runtime, SDK and ASP.NET Core.',
      takeaway: 'A supported baseline helps teams plan upgrades. For a containerized API, keep the runtime image current and rerun authentication and database integration tests before each rollout.',
      source: 'https://devblogs.microsoft.com/dotnet/announcing-dotnet-10/'
    }
  ];
}
