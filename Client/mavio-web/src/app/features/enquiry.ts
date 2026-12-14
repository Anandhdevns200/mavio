import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { api, apiError } from '../core/api';
import type { CatalogEntry } from './public';

@Component({
  imports: [ReactiveFormsModule],
  template: `
    <header class="public-intro">
      <div><h1>{{ kind === 'Quotation' ? 'Request a quotation' : 'Contact MAVIO Infotech' }}</h1>
      <p>Tell us what you want to build, improve, or automate.</p></div>
      <img src="/media/studio.jpg" width="1536" height="1024" alt="">
    </header>
    @if (reference()) {
      <p role="status">Your request was received. Keep your reference <strong>{{ reference() }}</strong>.</p>
    } @else {
      <form class="panel form enquiry-form" [formGroup]="form" (ngSubmit)="submit()">
        <label>Your name <input formControlName="name" maxlength="150" autocomplete="name" required></label>
        <label>Company <input formControlName="company" maxlength="150" autocomplete="organization"></label>
        <label>Email <input type="email" formControlName="email" maxlength="254" autocomplete="email" required></label>
        <label>Phone <input type="tel" formControlName="phone" maxlength="40" autocomplete="tel"></label>
        <label>Required service
          <select formControlName="service" required>
            <option value="">Select a service</option>
            @for (service of services(); track service.id) { <option [value]="service.name">{{ service.name }}</option> }
            <option value="Other">Other</option>
          </select>
        </label>
        <label>Estimated budget <input formControlName="budget" maxlength="100"></label>
        <label>Preferred timeline <input formControlName="timeline" maxlength="100"></label>
        <label>Project description <textarea formControlName="description" minlength="10" maxlength="4000" rows="5" required></textarea></label>
        <label hidden>Website <input formControlName="website" tabindex="-1" autocomplete="off"></label>
        <label class="check"><input type="checkbox" formControlName="consent" required> I agree to MAVIO using these details to respond to my request.</label>
        @if (error()) { <p role="alert">{{ error() }}</p> }
        <button [disabled]="submitting()">{{ submitting() ? 'Sending…' : 'Send request' }}</button>
      </form>
    }
  `
})
export class EnquiryForm {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly kind: 'Contact' | 'Quotation' = inject(ActivatedRoute).snapshot.data['kind'];
  protected readonly services = signal<CatalogEntry[]>([]);
  protected readonly submitting = signal(false);
  protected readonly reference = signal('');
  protected readonly error = signal('');
  private attempt?: { key: string; payload: string };
  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    company: [''],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    phone: [''],
    service: ['', Validators.required],
    budget: [''],
    timeline: [''],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(4000)]],
    website: [''],
    consent: [false, Validators.requiredTrue]
  });

  constructor() {
    this.http.get<CatalogEntry[]>(api + '/services').subscribe({
      next: items => this.services.set(items),
      error: () => this.error.set('The service list could not load. You can select Other.')
    });
  }

  protected submit(): void {
    if (this.submitting()) return;
    if (this.form.invalid || this.form.controls.description.value.trim().length < 10) {
      this.form.markAllAsTouched();
      this.error.set('Enter your name, a valid email, a service and a project description, then give consent.');
      return;
    }
    const request = { ...this.form.getRawValue(), kind: this.kind };
    const payload = JSON.stringify(request);
    if (this.attempt?.payload !== payload) this.attempt = { payload, key: crypto.randomUUID() };
    this.error.set('');
    this.submitting.set(true);
    this.http.post<{ reference: string }>(api + '/enquiries', request, { headers: { 'Idempotency-Key': this.attempt.key } })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: receipt => this.reference.set(receipt.reference),
        error: error => this.error.set(apiError(error, 'The request could not be sent. Please try again.'))
      });
  }
}
