import { DatePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { api, apiError } from '../core/api';
import { Operations, OperationsTab } from './operations';
import { Users } from './users';
import { BrandLogo } from '../shared/brand-logo';

const statuses = ['New', 'Contacted', 'InDiscussion', 'QuotationSent', 'Converted', 'Rejected', 'Closed'] as const;
type Status = typeof statuses[number];
interface Row { id: string; reference: string; name: string; company: string; service: string; status: Status; createdAt: string; }
interface Page { items: Row[]; total: number; page: number; pageSize: number; }
interface Detail {
  summary: Row; email: string; phone: string; budget: string; description: string; timeline: string;
  kind: string; customerId: string | null;
  history: { status: Status; note: string | null; actor: string; createdAt: string }[];
}
interface Dashboard {
  totalEnquiries: number; newEnquiries: number; convertedLeads: number; activeCustomers: number;
  activeProjects: number; approvedQuotationValues: { currency: string; total: number }[];
  revenue: { currency: string; total: number }[]; recentEnquiries: Row[];
}
type AdminTab = 'enquiries' | 'users' | OperationsTab;

@Component({
  imports: [ReactiveFormsModule, DatePipe, Operations, Users, BrandLogo],
  template: `
    <header class="admin-heading"><app-brand-logo /><h1>Administration</h1></header>
    @if (error()) { <p role="alert">{{ error() }}</p> }
    @if (busy()) { <p role="status">Working…</p> }
    @if (session() === 'signed-out') {
      <form class="panel form admin-login" [formGroup]="credentials" (ngSubmit)="login()">
        <label>Email <input type="email" formControlName="email" autocomplete="username" required></label>
        <label>Password <input type="password" formControlName="password" autocomplete="current-password" required></label>
        <button [disabled]="busy()">Sign in</button>
      </form>
    }
    @if (session() === 'signed-in') {
      <div class="admin-workspace">
      <aside class="admin-sidebar">
      <nav class="panel" aria-label="Administration sections">
        <button type="button" [attr.aria-pressed]="tab() === 'enquiries'" (click)="showEnquiries()">Enquiries</button>
        @if (administrator()) {
          @for (section of sections; track section) {
            <button type="button" class="section-name" [attr.aria-pressed]="tab() === section" (click)="tab.set(section)">{{ section }}</button>
          }
        }
        <button type="button" [disabled]="busy()" (click)="logout()">Sign out</button>
      </nav>
      </aside>
      <div class="admin-workspace-content">
      @switch (tab()) {
        @case ('customers') { <app-operations tab="customers" /> }
        @case ('quotations') { <app-operations tab="quotations" /> }
        @case ('projects') { <app-operations tab="projects" /> }
        @case ('users') { <app-users /> }
        @case ('enquiries') {
      @if (dashboard(); as metrics) {
        <dl class="cards">
          <div><dt>Total enquiries</dt><dd>{{ metrics.totalEnquiries }}</dd></div>
          <div><dt>New enquiries</dt><dd>{{ metrics.newEnquiries }}</dd></div>
          <div><dt>Converted leads</dt><dd>{{ metrics.convertedLeads }}</dd></div>
          <div><dt>Customers</dt><dd>{{ metrics.activeCustomers }}</dd></div>
          <div><dt>Active projects</dt><dd>{{ metrics.activeProjects }}</dd></div>
        </dl>
        @if (administrator()) {
          <h3>Revenue received</h3>
          <ul>
            @for (amount of metrics.revenue; track amount.currency) {
              <li>{{ amount.currency }} {{ amount.total }}</li>
            } @empty { <li>No payments recorded.</li> }
          </ul>
          <h3>Approved quotation value</h3>
          <ul>
            @for (amount of metrics.approvedQuotationValues; track amount.currency) {
              <li>{{ amount.currency }} {{ amount.total }}</li>
            } @empty { <li>No approved quotations.</li> }
          </ul>
        }
        <h3>Recent activity</h3>
        <ul>
          @for (item of metrics.recentEnquiries; track item.id) {
            <li><button type="button" class="link-button" [disabled]="busy()" (click)="open(item.id)">{{ item.reference }}</button>
              · {{ label(item.status) }} · {{ item.createdAt | date:'mediumDate' }}</li>
          } @empty { <li>No enquiries received.</li> }
        </ul>
      }
      <h2>Enquiries</h2>
      <form class="filters" [formGroup]="filters" (ngSubmit)="search()">
        <label>Search <input formControlName="search" maxlength="150"></label>
        <label>Status
          <select formControlName="status">
            <option value="">All statuses</option>
            @for (status of statusOptions; track status) { <option [value]="status">{{ label(status) }}</option> }
          </select>
        </label>
        <label>Order <select formControlName="order"><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
        <button [disabled]="busy()">Apply filters</button>
      </form>
      @if (page(); as result) {
        @if (!result.items.length) { <p>No enquiries match these filters.</p> }
        <ul class="enquiries">
          @for (item of result.items; track item.id) {
            <li>
              <button type="button" class="link-button" [disabled]="busy()" (click)="open(item.id)">{{ item.reference }}</button>
              <span>{{ item.name }} · {{ label(item.status) }} · {{ item.createdAt | date:'mediumDate' }}</span>
            </li>
          }
        </ul>
        <div class="filters">
          <button type="button" [disabled]="busy() || result.page <= 1" (click)="search(result.page - 1)">Previous</button>
          <span>Page {{ result.page }} · {{ result.total }} enquiries</span>
          <button type="button" [disabled]="busy() || result.page * result.pageSize >= result.total" (click)="search(result.page + 1)">Next</button>
        </div>
      }
      @if (detail(); as item) {
        <section class="panel">
          <h2>{{ item.summary.reference }}</h2>
          <p>{{ item.summary.name }} {{ item.summary.company }}</p>
          <p>{{ item.email }} {{ item.phone }}</p>
          <p>{{ item.kind }} · {{ item.summary.service }}</p>
          <p>Budget {{ item.budget || 'Unspecified' }} · Timeline {{ item.timeline || 'Unspecified' }}</p>
          <p class="preserve-lines">{{ item.description }}</p>
          @if (enquiryWrite()) {
          <form class="form" [formGroup]="update" (ngSubmit)="save(item.summary.id)">
            <label>Status
              <select formControlName="status">
                @for (status of statusOptions; track status) {
                  <option [value]="status" [disabled]="status === 'Converted' && !item.customerId">{{ label(status) }}</option>
                }
              </select>
            </label>
            <label>Internal note <textarea formControlName="note" maxlength="2000" rows="3"></textarea></label>
            <button [disabled]="busy()">Save status and note</button>
          </form>
          @if (!item.customerId && item.summary.status !== 'Closed' && item.summary.status !== 'Rejected') {
            <button type="button" [disabled]="busy()" (click)="convert(item.summary.id)">Convert to customer</button>
          }
          }
          @if (item.customerId) { <p>Customer ID {{ item.customerId }}</p> }
          <h3>History</h3>
          <ul>
            @for (entry of item.history; track $index) {
              <li>{{ entry.createdAt | date:'medium' }} · {{ label(entry.status) }} {{ entry.note }}</li>
            } @empty { <li>No changes recorded.</li> }
          </ul>
        </section>
      }
        }
      }
      </div>
      </div>
    }
  `
})
export class Admin {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly base = api + '/admin';
  private appliedFilters = { search: '', status: '', order: 'newest' };
  protected readonly statusOptions = statuses;
  protected readonly sections = ['customers', 'quotations', 'projects', 'users'] as const;
  protected readonly tab = signal<AdminTab>('enquiries');
  protected readonly administrator = signal(false);
  protected readonly enquiryWrite = signal(false);
  protected readonly session = signal<'checking' | 'signed-in' | 'signed-out'>('checking');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly dashboard = signal<Dashboard | null>(null);
  protected readonly page = signal<Page | null>(null);
  protected readonly detail = signal<Detail | null>(null);
  protected readonly credentials = this.fb.group({
    email: ['', [Validators.email, Validators.required]], password: ['', Validators.required]
  });
  protected readonly filters = this.fb.group({ search: [''], status: [''], order: ['newest'] });
  protected readonly update = this.fb.group({ status: this.fb.control<Status>('New'), note: [''] });

  constructor() {
    void this.act(async () => {
      try {
        await this.loadSession();
      } catch (error) {
        this.session.set('signed-out');
        if (!(error instanceof HttpErrorResponse && error.status === 401)) throw error;
        return;
      }
      this.session.set('signed-in');
      await this.reload(1);
    });
  }

  protected label(status: Status): string {
    return status.replace(/([a-z])([A-Z])/g, '$1 $2');
  }

  protected login(): void {
    if (this.credentials.invalid) {
      this.error.set('Enter a valid email address and your password.');
      return;
    }
    void this.act(async () => {
      await firstValueFrom(this.http.post(this.base + '/session', this.credentials.getRawValue(), await this.csrf()));
      this.credentials.reset();
      await this.loadSession();
      this.session.set('signed-in');
      await this.reload(1);
    });
  }

  protected logout(): void {
    void this.act(async () => {
      await firstValueFrom(this.http.delete(this.base + '/session', await this.csrf()));
      this.clearSession();
    });
  }

  protected search(page?: number): void {
    if (page === undefined) this.appliedFilters = this.filters.getRawValue();
    void this.act(() => this.loadPage(page ?? 1));
  }

  protected open(id: string): void { void this.act(() => this.loadDetail(id)); }

  protected showEnquiries(): void {
    this.tab.set('enquiries');
    void this.act(() => this.reload(this.page()?.page ?? 1));
  }

  protected save(id: string): void {
    void this.act(async () => {
      await firstValueFrom(this.http.patch(this.base + '/enquiries/' + id + '/status', this.update.getRawValue(), await this.csrf()));
      await Promise.all([this.loadDetail(id), this.reload(this.page()?.page ?? 1)]);
    });
  }

  protected convert(id: string): void {
    void this.act(async () => {
      await firstValueFrom(this.http.post(this.base + '/enquiries/' + id + '/convert', {}, await this.csrf()));
      await Promise.all([this.loadDetail(id), this.reload(this.page()?.page ?? 1)]);
    });
  }

  private async csrf(): Promise<{ headers: { 'X-CSRF-Token': string } }> {
    const { token } = await firstValueFrom(this.http.get<{ token: string }>(this.base + '/session/csrf'));
    return { headers: { 'X-CSRF-Token': token } };
  }

  private async loadPage(page: number): Promise<void> {
    const { search, status, order } = this.appliedFilters;
    const params = { page, search, oldestFirst: order === 'oldest', ...(status ? { status } : {}) };
    const results = await firstValueFrom(this.http.get<Page>(this.base + '/enquiries', { params }));
    this.page.set(results);
  }

  private async reload(page: number): Promise<void> {
    await Promise.all([
      this.loadPage(page),
      firstValueFrom(this.http.get<Dashboard>(this.base + '/dashboard')).then(value => this.dashboard.set(value))
    ]);
  }

  private async loadDetail(id: string): Promise<void> {
    const item = await firstValueFrom(this.http.get<Detail>(this.base + '/enquiries/' + id));
    this.detail.set(item);
    this.update.reset({ status: item.summary.status, note: '' });
  }

  private async loadSession(): Promise<void> {
    const session = await firstValueFrom(this.http.get<{ administrator: boolean; enquiryWrite: boolean }>(this.base + '/session'));
    this.administrator.set(session.administrator);
    this.enquiryWrite.set(session.enquiryWrite);
  }

  private clearSession(): void {
    this.session.set('signed-out');
    this.dashboard.set(null);
    this.detail.set(null);
    this.page.set(null);
    this.tab.set('enquiries');
    this.administrator.set(false);
    this.enquiryWrite.set(false);
  }

  private async act(action: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await action();
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) this.clearSession();
      this.error.set(apiError(error, 'The operation could not be completed. Try again.'));
    } finally {
      this.busy.set(false);
    }
  }
}
