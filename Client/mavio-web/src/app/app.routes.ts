import { Routes } from '@angular/router';
import { products, services } from './features/solutions-data';

export const routes: Routes = [
  { path: '', title: 'Engineering Possibilities | MAVIO Infotech', loadComponent: () => import('./features/public').then(m => m.Home) },
  { path: 'about', title: 'About | MAVIO Infotech', loadComponent: () => import('./features/public').then(m => m.About) },
  { path: 'services', title: 'Services | MAVIO Infotech', data: { catalog: 'services' }, loadComponent: () => import('./features/public').then(m => m.Catalog) },
  { path: 'products', title: 'Products | MAVIO Infotech', data: { catalog: 'products' }, loadComponent: () => import('./features/public').then(m => m.Catalog) },
  ...services.map(item => ({
    path: 'services/' + item.id,
    title: item.name + ' | MAVIO Infotech',
    data: { id: item.id, description: item.benefit },
    loadComponent: () => import('./features/solution-pages').then(m => m.SolutionPage)
  })),
  ...products.map(item => ({
    path: 'products/' + item.id,
    title: item.name + ' | MAVIO Infotech',
    data: { id: item.id, product: true, description: item.benefit },
    loadComponent: () => import('./features/solution-pages').then(m => m.SolutionPage)
  })),
  { path: 'industries', title: 'Industries | MAVIO Infotech', loadComponent: () => import('./features/solution-pages').then(m => m.Industries) },
  { path: 'insights', title: 'Technology insights | MAVIO Infotech', loadComponent: () => import('./features/insights').then(m => m.Insights) },
  { path: 'contact', title: 'Contact | MAVIO Infotech', data: { kind: 'Contact' }, loadComponent: () => import('./features/enquiry').then(m => m.EnquiryForm) },
  { path: 'quotation', title: 'Request a quote | MAVIO Infotech', data: { kind: 'Quotation' }, loadComponent: () => import('./features/enquiry').then(m => m.EnquiryForm) },
  { path: 'admin', title: 'Administration | MAVIO Infotech', loadComponent: () => import('./features/admin').then(m => m.Admin) },
  ...['privacy', 'terms', 'cookies'].map(policy => ({
    path: policy,
    title: policy[0].toUpperCase() + policy.slice(1) + ' | MAVIO Infotech',
    data: { policy },
    loadComponent: () => import('./features/solution-pages').then(m => m.PolicyPage)
  })),
  { path: '**', title: 'Page not found | MAVIO Infotech', loadComponent: () => import('./features/solution-pages').then(m => m.NotFound) }
];
