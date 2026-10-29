import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface ShortUrlResponse {
  shortCode: string;
  shortUrl: string;
  originalUrl: string;
  createdAt: string;
  clickCount: number;
}

@Component({
  selector: 'app-shorten',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container">
      <h1>URL Shortener</h1>
      <p class="subtitle">Paste a long URL. Get a short one.</p>

      <form (ngSubmit)="shorten()" #f="ngForm">
        <div class="form-group">
          <label for="url">Original URL</label>
          <input
            id="url"
            type="url"
            name="url"
            [(ngModel)]="originalUrl"
            required
            placeholder="https://example.com/very/long/path"
            [disabled]="loading()"
          />
        </div>
        <button type="submit" [disabled]="f.invalid || loading()">
          {{ loading() ? 'Shortening…' : 'Shorten' }}
        </button>
      </form>

      @if (error()) {
        <div class="error">{{ error() }}</div>
      }

      @if (result(); as result) {
        <div class="result">
          <p>Short URL:</p>
          <a [href]="result.shortUrl" target="_blank" rel="noopener">{{ result.shortUrl }}</a>
          <div class="stats">
            Code: {{ result.shortCode }} · Clicks: {{ result.clickCount }}
          </div>
        </div>
      }
    </div>
  `
})
export class ShortenComponent {
  originalUrl = '';
  result = signal<ShortUrlResponse | null>(null);
  error = signal<string | null>(null);
  loading = signal(false);

  private readonly apiBase = 'http://localhost:8085'; /*Edited to match the backend's port*/

  constructor(private http: HttpClient) {}

  shorten(): void {
    this.loading.set(true);
    this.error.set(null);
    this.result.set(null);

    this.http.post<ShortUrlResponse>(`${this.apiBase}/api/v1/urls`, {
      originalUrl: this.originalUrl
    }).subscribe({
      next: (res) => {
        this.result.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.detail || err.error?.error || err.message || 'Request failed');
        this.loading.set(false);
      }
    });
  }
}
