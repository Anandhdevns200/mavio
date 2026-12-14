import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { api, apiError } from '../core/api';

export type OperationsTab = 'customers' | 'quotations' | 'projects';
interface CustomerInput { name: string; company: string; email: string; phone: string; }
interface Customer extends CustomerInput { id: string; }
interface CustomerDetail { customer: Customer; quotations: Quotation[]; projects: Project[]; }
interface QuoteLine { description: string; quantity: number; unitPrice: number; }
type QuoteStatus = 'Draft' | 'Sent' | 'Approved' | 'Rejected';
interface Quotation {
  id: string; customerId: string; status: QuoteStatus; currency: string; validUntil: string;
  subtotal: number; discount: number; tax: number; total: number; items: QuoteLine[];
}
const projectStatuses = ['Planned', 'Active', 'Completed', 'OnHold'] as const;
type ProjectStatus = typeof projectStatuses[number];
interface ProjectInput { customerId: string; name: string; deadline: string; status: ProjectStatus; notes: string; }
interface Project extends ProjectInput { id: string; milestones: Milestone[]; }
interface Milestone { id: string; name: string; dueOn: string; completed: boolean; }
interface Invoice {
  id: string; currency: string; amount: number; paidAmount: number;
  payments: { reference: string; amount: number; receivedOn: string }[];
}

@Component({
  selector: 'app-operations',
  imports: [ReactiveFormsModule],
  templateUrl: './operations.html'
})
export class Operations {
  readonly tab = input.required<OperationsTab>();
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly base = api + '/admin';
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly page = signal(1);
  protected readonly nextPage = signal(false);
  protected readonly customerSearch = this.fb.control('');
  protected readonly customers = signal<Customer[]>([]);
  protected readonly quotations = signal<Quotation[]>([]);
  protected readonly projects = signal<Project[]>([]);
  protected readonly selectedCustomer = signal<CustomerDetail | null>(null);
  protected readonly selectedQuotation = signal<Quotation | null>(null);
  protected readonly selectedProject = signal<Project | null>(null);
  protected readonly invoice = signal<Invoice | null>(null);
  protected readonly projectStatuses = projectStatuses;

  protected readonly customer = this.fb.group({
    name: ['', Validators.required], company: [''], email: ['', [Validators.required, Validators.email]], phone: ['']
  });
  protected readonly quotation = this.fb.group({
    customerId: ['', Validators.required], currency: ['', [Validators.required, Validators.pattern(/^[A-Z]{3}$/)]],
    validUntil: ['', Validators.required], taxRate: [0, [Validators.min(0), Validators.max(100)]],
    discount: [0, Validators.min(0)], items: this.fb.array([this.quoteLine()])
  });
  protected readonly project = this.fb.group({
    customerId: ['', Validators.required], name: ['', Validators.required], deadline: ['', Validators.required],
    status: this.fb.control<ProjectStatus>('Planned'), notes: ['']
  });
  protected readonly milestone = this.fb.group({ name: ['', Validators.required], dueOn: ['', Validators.required] });
  protected readonly payment = this.fb.group({
    reference: ['', Validators.required], amount: [0, Validators.min(0.01)], receivedOn: ['', Validators.required]
  });

  ngOnInit(): void { this.list(1); }

  protected get lines(): FormArray<ReturnType<Operations['quoteLine']>> { return this.quotation.controls.items; }

  protected list(page: number): void { void this.run(() => this.load(page)); }

  protected selectCustomer(id: string): void {
    void this.run(async () => {
      const detail = await firstValueFrom(this.http.get<CustomerDetail>(this.base + '/customers/' + id));
      this.selectedCustomer.set(detail);
      this.customer.reset(detail.customer);
    });
  }

  protected newCustomer(): void { this.selectedCustomer.set(null); this.customer.reset(); }

  protected saveCustomer(): void {
    if (this.customer.invalid) return this.invalid();
    void this.run(async () => {
      const id = this.selectedCustomer()?.customer.id;
      const saved = await this.write<Customer>(id ? 'PUT' : 'POST', '/customers' + (id ? '/' + id : ''),
        this.customer.getRawValue());
      const detail = await firstValueFrom(this.http.get<CustomerDetail>(this.base + '/customers/' + saved.id));
      this.selectedCustomer.set(detail);
      this.customer.reset(detail.customer);
      await this.load(this.page());
      this.message.set('Customer saved.');
    });
  }

  protected addLine(): void { if (this.lines.length < 50) this.lines.push(this.quoteLine()); }

  protected saveQuotation(): void {
    if (this.quotation.invalid) return this.invalid();
    void this.run(async () => {
      const saved = await this.write<Quotation>('POST', '/quotations', this.quotation.getRawValue());
      this.selectedQuotation.set(saved);
      this.invoice.set(null);
      this.lines.clear();
      this.addLine();
      this.quotation.reset();
      await this.load(1);
      this.message.set('Quotation created.');
    });
  }

  protected updateQuotation(id: string, status: QuoteStatus): void {
    void this.run(async () => {
      this.selectedQuotation.set(await this.write<Quotation>('PATCH', '/quotations/' + id + '/status', { status }));
      await this.load(this.page());
      this.message.set('Quotation updated.');
    });
  }

  protected printQuotation(): void { window.print(); }

  protected selectQuotation(item: Quotation): void {
    this.selectedQuotation.set(item);
    this.invoice.set(null);
    this.payment.reset();
    if (item.status !== 'Approved') return;
    void this.run(async () => {
      try {
        this.invoice.set(await firstValueFrom(this.http.get<Invoice>(this.base + '/quotations/' + item.id + '/invoice')));
      } catch (error) {
        if (!(error instanceof HttpErrorResponse && error.status === 404)) throw error;
      }
    });
  }

  protected issueInvoice(id: string): void {
    void this.run(async () => {
      this.invoice.set(await this.write<Invoice>('POST', '/quotations/' + id + '/invoice', {}));
      this.message.set('Invoice issued.');
    });
  }

  protected recordPayment(id: string): void {
    if (this.payment.invalid) return this.invalid();
    void this.run(async () => {
      this.invoice.set(await this.write<Invoice>('POST', '/quotations/' + id + '/invoice/payments',
        this.payment.getRawValue()));
      this.payment.reset();
      this.message.set('Payment recorded.');
    });
  }

  protected selectProject(item: Project): void { this.selectedProject.set(item); this.project.reset(item); }

  protected newProject(): void { this.selectedProject.set(null); this.project.reset(); this.milestone.reset(); }

  protected saveProject(): void {
    if (this.project.invalid) return this.invalid();
    void this.run(async () => {
      const id = this.selectedProject()?.id;
      const result = await this.write<Project>(id ? 'PUT' : 'POST', '/projects' + (id ? '/' + id : ''),
        this.project.getRawValue());
      this.selectProject(result);
      await this.load(id ? this.page() : 1);
      this.message.set('Project saved.');
    });
  }

  protected addMilestone(id: string): void {
    if (this.milestone.invalid) return this.invalid();
    void this.run(async () => {
      const result = await this.write<Project>('POST', '/projects/' + id + '/milestones', this.milestone.getRawValue());
      this.selectedProject.set(result);
      this.milestone.reset();
      await this.load(this.page());
      this.message.set('Milestone added.');
    });
  }

  protected completeMilestone(projectId: string, item: Milestone): void {
    void this.run(async () => {
      this.selectedProject.set(await this.write<Project>('PATCH', '/projects/' + projectId + '/milestones/' + item.id,
        { completed: !item.completed }));
      await this.load(this.page());
      this.message.set('Milestone updated.');
    });
  }

  private quoteLine() {
    return this.fb.group({
      description: ['', Validators.required], quantity: [1, Validators.min(0.01)], unitPrice: [0, Validators.min(0)]
    });
  }

  private async load(page: number): Promise<void> {
    const tab = this.tab();
    const search = this.customerSearch.value.trim();
    if (tab === 'customers') {
      const items = await firstValueFrom(this.http.get<Customer[]>(this.base + '/customers', { params: { page, search } }));
      this.customers.set(items);
      this.nextPage.set(items.length === 25);
    } else if (tab === 'quotations') {
      const items = await firstValueFrom(this.http.get<Quotation[]>(this.base + '/quotations', { params: { page } }));
      this.quotations.set(items);
      this.nextPage.set(items.length === 25);
    } else {
      const items = await firstValueFrom(this.http.get<Project[]>(this.base + '/projects', { params: { page } }));
      this.projects.set(items);
      this.nextPage.set(items.length === 25);
    }
    this.page.set(page);
  }

  private async write<T>(method: string, path: string, body: unknown): Promise<T> {
    const { token } = await firstValueFrom(this.http.get<{ token: string }>(this.base + '/session/csrf'));
    return firstValueFrom(this.http.request<T>(method, this.base + path, { body, headers: { 'X-CSRF-Token': token } }));
  }

  private invalid(): void { this.error.set('Review the required fields and try again.'); }

  private async run(action: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    try { await action(); }
    catch (error) { this.error.set(apiError(error, 'The operation could not be completed.')); }
    finally { this.busy.set(false); }
  }
}
