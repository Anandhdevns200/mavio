import { HttpErrorResponse } from '@angular/common/http';

export const api = '/api/v1';

export function apiError(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  if (error.status === 429) return 'Too many requests. Please wait a minute and try again.';
  if (error.status === 401) return 'Check your credentials or sign in again.';
  const problem = error.error;
  if (typeof problem?.detail === 'string') return problem.detail;
  if (problem?.errors && typeof problem.errors === 'object') {
    return Object.values(problem.errors).flat().filter(value => typeof value === 'string').join(' ') || fallback;
  }
  return fallback;
}
