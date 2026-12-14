import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { api, apiError } from '../core/api';

interface Account { id: string; email: string; inactive: boolean; roles: string[]; }
type AccountRole = 'EnquiryViewer' | 'EnquiryOperator';

@Component({
  selector: 'app-users',
  imports: [ReactiveFormsModule],
  template: `
    <h2>Users</h2>
    @if (error()) { <p role="alert">{{ error() }}</p> }
    @if (busy()) { <p role="status">Working…</p> }
    <ul>
      @for (account of accounts(); track account.id) {
        <li>{{ account.email }} · {{ account.roles.join(', ') }} · {{ account.inactive ? 'Inactive' : 'Active' }}
          @if (!account.roles.includes('Administrator') && (account.roles.includes('EnquiryOperator') || account.roles.includes('EnquiryViewer'))) {
            <button type="button" [disabled]="busy()" (click)="activate(account)">
              {{ account.inactive ? 'Activate' : 'Deactivate' }}
            </button>
            <button type="button" [disabled]="busy()" (click)="changeRole(account)">
              {{ account.roles.includes('EnquiryOperator') ? 'Make viewer' : 'Make operator' }}
            </button>
          }
        </li>
      }
    </ul>
    <div class="filters">
      <button type="button" [disabled]="busy() || page() <= 1" (click)="list(page() - 1)">Previous</button>
      <span>Page {{ page() }}</span>
      <button type="button" [disabled]="busy() || accounts().length < 25" (click)="list(page() + 1)">Next</button>
    </div>
    <form class="panel form" [formGroup]="form" (ngSubmit)="create()">
      <h3>Create a staff account</h3>
      <p>Viewers can read enquiries. Operators can also update enquiries and convert them into customers.</p>
      <label>Email <input type="email" formControlName="email" maxlength="254" required></label>
      <label>Initial password <input type="password" formControlName="password" autocomplete="new-password" minlength="12" maxlength="256" required></label>
      <label>Role
        <select formControlName="role">
          <option value="EnquiryViewer">Enquiry viewer</option>
          <option value="EnquiryOperator">Enquiry operator</option>
        </select>
      </label>
      <button [disabled]="busy()">Create account</button>
    </form>
  `
})
export class Users {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly accounts = signal<Account[]>([]);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly page = signal(1);
  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(12)]],
    role: this.fb.control<AccountRole>('EnquiryViewer')
  });

  constructor() { this.list(1); }

  protected list(page: number): void { void this.run(() => this.load(page)); }

  protected create(): void {
    if (this.form.invalid) {
      this.error.set('Enter a valid email and a password of at least 12 characters.');
      return;
    }
    void this.run(async () => {
      await firstValueFrom(this.http.post(api + '/admin/users', this.form.getRawValue(), await this.options()));
      this.form.reset();
      await this.load(1);
    });
  }

  protected activate(account: Account): void {
    void this.run(async () => {
      await firstValueFrom(this.http.patch(api + '/admin/users/' + encodeURIComponent(account.id) + '/activation',
        { active: account.inactive }, await this.options()));
      await this.load(this.page());
    });
  }

  protected changeRole(account: Account): void {
    const role: AccountRole = account.roles.includes('EnquiryOperator') ? 'EnquiryViewer' : 'EnquiryOperator';
    void this.run(async () => {
      await firstValueFrom(this.http.patch(api + '/admin/users/' + encodeURIComponent(account.id) + '/role',
        { role }, await this.options()));
      await this.load(this.page());
    });
  }

  private async load(page: number): Promise<void> {
    this.accounts.set(await firstValueFrom(this.http.get<Account[]>(api + '/admin/users', { params: { page } })));
    this.page.set(page);
  }

  private async options(): Promise<{ headers: { 'X-CSRF-Token': string } }> {
    const result = await firstValueFrom(this.http.get<{ token: string }>(api + '/admin/session/csrf'));
    return { headers: { 'X-CSRF-Token': result.token } };
  }

  private async run(action: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try { await action(); }
    catch (error) { this.error.set(apiError(error, 'Could not update the user list.')); }
    finally { this.busy.set(false); }
  }
}
