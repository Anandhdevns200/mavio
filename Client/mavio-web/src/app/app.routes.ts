import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', title: 'Engineering Possibilities | MAVIO Infotech', loadComponent: () => import('./features/public').then(m => m.Home) },
  { path: 'about', title: 'About | MAVIO Infotech', loadComponent: () => import('./features/public').then(m => m.About) },
  { path: 'services', title: 'Services | MAVIO Infotech', data: { catalog: 'services' }, loadComponent: () => import('./features/public').then(m => m.Catalog) },
  { path: 'products', title: 'Products | MAVIO Infotech', data: { catalog: 'products' }, loadComponent: () => import('./features/public').then(m => m.Catalog) },
  { path: 'insights', title: 'Technology insights | MAVIO Infotech', loadComponent: () => import('./features/insights').then(m => m.Insights) },
  { path: 'contact', title: 'Contact | MAVIO Infotech', data: { kind: 'Contact' }, loadComponent: () => import('./features/enquiry').then(m => m.EnquiryForm) },
  { path: 'quotation', title: 'Request a quote | MAVIO Infotech', data: { kind: 'Quotation' }, loadComponent: () => import('./features/enquiry').then(m => m.EnquiryForm) },
  { path: 'admin', title: 'Administration | MAVIO Infotech', loadComponent: () => import('./features/admin').then(m => m.Admin) },
  { path: '**', redirectTo: '' }
];
