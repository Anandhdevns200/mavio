import { Component, DestroyRef, DOCUMENT, inject, signal } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BrandLogo } from './shared/brand-logo';
import { SiteFooter } from './shared/site-footer';
import { products, services } from './features/solutions-data';

type Theme = 'system' | 'light' | 'dark';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, BrandLogo, SiteFooter],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly services = services;
  protected readonly products = products;
  protected menuOpen = false;
  protected readonly adminLayout = signal(false);
  private readonly document = inject(DOCUMENT);
  private readonly systemTheme = this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');
  protected readonly theme = signal<Theme>(this.savedTheme());

  constructor() {
    const router = inject(Router);
    const document = this.document;
    const meta = inject(Meta);
    const onSystemChange = () => this.applyTheme();
    this.systemTheme?.addEventListener('change', onSystemChange);
    inject(DestroyRef).onDestroy(() => this.systemTheme?.removeEventListener('change', onSystemChange));
    this.applyTheme();
    router.events.pipe(takeUntilDestroyed()).subscribe(event => {
      if (!(event instanceof NavigationEnd)) return;
      const path = router.parseUrl(event.urlAfterRedirects).root.children['primary']?.segments.map(segment => segment.path).join('/') ?? '';
      this.adminLayout.set(path === 'admin');
      let route = router.routerState.snapshot.root;
      while (route.firstChild) route = route.firstChild;
      const siteUrl = 'https://mavio-infotech.onrender.com/';
      const canonical = siteUrl + path;
      const descriptions: Record<string, string> = {
        about: 'Meet the founder-led MAVIO Infotech team and learn how we deliver software in Tamil Nadu.',
        services: 'Explore MAVIO software engineering, integration, cloud, automation and support services.',
        products: 'Explore MAVIO Inventory, Flow and Connect, three business software concepts in development.',
        industries: 'Find relevant software solutions for manufacturing, logistics, retail, education and service teams.',
        contact: 'Contact MAVIO Infotech about a software development or automation project.',
        quotation: 'Request a project quotation from MAVIO Infotech.',
        insights: 'Read MAVIO technology insights about Angular, .NET and PostgreSQL.'
      };
      const description = route.data['description'] ?? descriptions[path] ??
        'MAVIO Infotech builds custom applications, integrations and business automation.';
      document.querySelector('link[rel="canonical"]')?.setAttribute('href', canonical);
      meta.updateTag({ name: 'description', content: description });
      meta.updateTag({ property: 'og:description', content: description });
      meta.updateTag({ property: 'og:title', content: route.title ?? 'MAVIO Infotech' });
      meta.updateTag({ property: 'og:url', content: canonical });
      meta.updateTag({ name: 'robots', content: path === 'admin' || route.routeConfig?.path === '**' ? 'noindex' : 'index,follow' });
    });
  }

  protected setTheme(value: string): void {
    if (value !== 'system' && value !== 'light' && value !== 'dark') return;
    this.theme.set(value);
    try { this.document.defaultView?.localStorage.setItem('mavio-theme', value); } catch {}
    this.applyTheme();
  }

  private savedTheme(): Theme {
    try {
      const value = this.document.defaultView?.localStorage.getItem('mavio-theme');
      if (value === 'dark' || value === 'light') return value;
    } catch {}
    return 'system';
  }

  private applyTheme(): void {
    const preference = this.theme();
    this.document.documentElement.dataset['theme'] =
      preference === 'system' ? (this.systemTheme?.matches ? 'dark' : 'light') : preference;
  }
}
