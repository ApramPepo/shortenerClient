import { Component } from '@angular/core';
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
            [disabled]="loading"
          />
        </div>
        <button type="submit" [disabled]="f.invalid || loading">
          {{ loading ? 'Shortening…' : 'Shorten' }}
        </button>
      </form>

      @if (error) {
        <div class="error">{{ error }}</div>
      }

      @if (result) {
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
  result: ShortUrlResponse | null = null;
  error: string | null = null;
  loading = false;

  private readonly apiBase = 'http://localhost:8085'; /*Edited to match the backend's port*/

  constructor(private http: HttpClient) {}

  shorten(): void {
    this.loading = true;
    this.error = null;
    this.result = null;

    this.http.post<ShortUrlResponse>(`${this.apiBase}/api/v1/urls`, {
      originalUrl: this.originalUrl
    }).subscribe({
      next: (res) => {
        this.result = res;
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.detail || err.error?.error || err.message || 'Request failed';
        this.loading = false;
      }
    });
  }
}
