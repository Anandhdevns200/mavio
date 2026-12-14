import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { api, apiError } from '../core/api';
import type { CatalogEntry } from './public';
import { services as serviceDetails, products } from './solutions-data';

@Component({
  imports: [ReactiveFormsModule],
  template: `
    <header class="public-intro">
      <div><h1>{{ kind === 'Quotation' ? 'Request a quotation' : 'Contact MAVIO Infotech' }}</h1>
      <p>Tell us what you want to build, improve, or automate.</p></div>
      <img src="/media/studio.webp" width="1536" height="1024" alt="">
    </header>
    @if (reference()) {
      <p role="status">Your request was received. Keep your reference <strong>{{ reference() }}</strong>.</p>
    } @else {
      <div class="enquiry-layout">
      <form class="panel form enquiry-form" [formGroup]="form" (ngSubmit)="submit()">
        <label>Your name <input formControlName="name" maxlength="150" autocomplete="name" required
          [attr.aria-invalid]="invalid('name')" [attr.aria-describedby]="invalid('name') ? 'name-error' : null"></label>
        @if (invalid('name')) { <span class="field-error" id="name-error">Enter your name.</span> }
        <label>Company <input formControlName="company" maxlength="150" autocomplete="organization"></label>
        <label>Email <input type="email" formControlName="email" maxlength="254" autocomplete="email" required
          [attr.aria-invalid]="invalid('email')" [attr.aria-describedby]="invalid('email') ? 'email-error' : null"></label>
        @if (invalid('email')) { <span class="field-error" id="email-error">Enter a valid email address.</span> }
        <label>Phone <input type="tel" formControlName="phone" maxlength="40" autocomplete="tel"></label>
        <label>Required service
          <select formControlName="service" required [attr.aria-invalid]="invalid('service')" [attr.aria-describedby]="invalid('service') ? 'service-error' : null">
            <option value="">Select a service</option>
            @for (service of services(); track service.id) { <option [value]="service.name">{{ service.name }}</option> }
            @for (product of productOptions; track product.id) { <option [value]="product.name">{{ product.name }} — early access</option> }
            <option value="Other">Other</option>
          </select>
        </label>
        @if (invalid('service')) { <span class="field-error" id="service-error">Select a service or product.</span> }
        <label>Estimated budget <input formControlName="budget" maxlength="100"></label>
        <label>Preferred timeline <input formControlName="timeline" maxlength="100"></label>
        <label>Project description <textarea formControlName="description" minlength="10" maxlength="4000" rows="5" required
          [attr.aria-invalid]="invalid('description')" [attr.aria-describedby]="invalid('description') ? 'description-error' : null"></textarea></label>
        @if (invalid('description')) { <span class="field-error" id="description-error">Enter at least 10 characters about your project.</span> }
        <label hidden>Website <input formControlName="website" tabindex="-1" autocomplete="off"></label>
        <label class="check"><input type="checkbox" formControlName="consent" required
          [attr.aria-invalid]="invalid('consent')" [attr.aria-describedby]="invalid('consent') ? 'consent-error' : null"> I agree to MAVIO using these details to respond to my request.</label>
        @if (invalid('consent')) { <span class="field-error" id="consent-error">Give consent before submitting.</span> }
        @if (error()) { <p role="alert">{{ error() }}</p> }
        <button [disabled]="submitting()">{{ submitting() ? 'Sending…' : 'Send request' }}</button>
      </form>
      <aside class="panel enquiry-guide">
        <h2>What happens next?</h2>
        <p>Share the workflow you want to improve, who uses it, and any timeline or budget constraints.</p>
        <ol><li>Submit your project details.</li><li>Keep the enquiry reference shown after submission.</li><li>MAVIO reviews your enquiry and can follow up at the email address you provide.</li></ol>
      </aside>
      </div>
    }
  `
})
export class EnquiryForm {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly route = inject(ActivatedRoute).snapshot;
  protected readonly kind: 'Contact' | 'Quotation' = this.route.data['kind'];
  protected readonly productOptions = products;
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
    const selection = this.route.queryParamMap.get('selection');
    const product = products.find(item => item.name === selection);
    if (product) this.form.controls.service.setValue(product.name);
    this.http.get<CatalogEntry[]>(api + '/services').subscribe({
      next: items => {
        this.services.set(items);
        const detail = serviceDetails.find(item => item.name === selection);
        const preselected = items.find(item => item.id === detail?.id);
        if (preselected && !this.form.controls.service.value) this.form.controls.service.setValue(preselected.name);
      },
      error: () => this.error.set('The service list could not load. You can select Other.')
    });
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const field = this.form.controls[name];
    return field.invalid && field.touched;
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
