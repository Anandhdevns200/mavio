import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BrandLogo } from './brand-logo';
import { products, services } from '../features/solutions-data';

@Component({
  selector: 'app-site-footer',
  imports: [BrandLogo, RouterLink],
  template: `
    <footer class="site-footer">
      <div class="footer-grid">
        <div><app-brand-logo [dark]="true" [tagline]="true" /><p>Founder-led software engineering in Tamil Nadu, India.</p></div>
        <nav aria-label="Company"><h2>Company</h2><a routerLink="/about">About Us</a><a routerLink="/industries">Industries</a><a routerLink="/insights">Insights</a><a routerLink="/contact">Contact Us</a></nav>
        <nav aria-label="Services"><h2>Services</h2>
          @for (item of services; track item.id) { <a [routerLink]="['/services', item.id]">{{ item.name }}</a> }
        </nav>
        <nav aria-label="Products"><h2>Products</h2>
          @for (item of products; track item.id) { <a [routerLink]="['/products', item.id]">{{ item.name }}</a> }
        </nav>
      </div>
      <div class="footer-bottom"><span>© {{ year }} MAVIO Infotech</span><a routerLink="/privacy">Privacy</a>
      <a routerLink="/terms">Terms</a><a routerLink="/cookies">Cookies</a><a routerLink="/admin">Administrator sign-in</a></div>
    </footer>
  `
})
export class SiteFooter {
  protected readonly services = services;
  protected readonly products = products;
  protected readonly year = new Date().getFullYear();
}
