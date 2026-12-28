import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { catchError, of } from 'rxjs';
import { ShortUrlRecord, StateService } from '../state.service';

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

      @if (history().length) {
        <div class="history-panel">
          <h2>Recent links</h2>

          <div class="history-list">
            <table>
              <thead>
                <tr>
                  <th>Short URL</th>
                  <th>Original URL</th>
                  <th>Clicks</th>
                  <th>Delete</th>
                </tr>
              </thead>
              <tbody>
                @for (item of pagedHistory; track item.shortCode) {
                  <tr>
                    <td>
                      <a [href]="item.shortUrl" target="_blank" rel="noopener">{{ item.shortUrl }}</a>
                    </td>
                    <td class="original-url">{{ item.originalUrl }}</td>
                    <td>{{ item.clickCount }}</td>
                    <td>
                      <button
                        type="button"
                        class="delete-btn"
                        [disabled]="deleting() === item.shortCode"
                        (click)="deleteLink(item.shortCode)"
                      >
                        {{ deleting() === item.shortCode ? 'Deleting…' : 'Delete' }}
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="pager">
            <button type="button" [disabled]="page() === 1" (click)="goToPage(page() - 1)">
              Prev
            </button>

            <span>Page {{ page() }} of {{ totalPages }}</span>

            <button type="button" [disabled]="page() === totalPages" (click)="goToPage(page() + 1)">
              Next
            </button>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .container {
      max-width: 1100px;
      margin: 40px auto;
      padding: 0 16px;
      font-family: Arial, sans-serif;
    }

    .subtitle {
      color: #555;
      margin-bottom: 24px;
    }

    .form-group {
      margin-bottom: 16px;
    }

    label {
      display: block;
      margin-bottom: 8px;
      font-weight: 600;
    }

    input {
      width: 100%;
      max-width: 700px;
      padding: 10px 12px;
      border: 1px solid #ccc;
      border-radius: 6px;
      font-size: 15px;
      box-sizing: border-box;
    }

    button {
      padding: 10px 16px;
      border: 0;
      border-radius: 6px;
      background: #1976d2;
      color: white;
      cursor: pointer;
      font-weight: 600;
    }

    button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .error {
      margin-top: 16px;
      color: #b00020;
      font-weight: 600;
    }

    .result {
      margin-top: 24px;
      padding: 16px;
      border: 1px solid #d0d7de;
      border-radius: 8px;
      background: #f8fafc;
    }

    .stats {
      margin-top: 8px;
      color: #555;
    }

    .history-panel {
      margin-top: 28px;
      border-top: 1px solid #e5e7eb;
      padding-top: 24px;
    }

    .history-list {
      overflow-x: auto;
      margin-top: 12px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      min-width: 760px;
    }

    th, td {
      text-align: left;
      padding: 10px 8px;
      border-bottom: 1px solid #e5e7eb;
      vertical-align: top;
    }

    th {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #57606a;
    }

    .original-url {
      max-width: 360px;
      word-break: break-word;
    }

    .delete-btn {
      background: #d32f2f;
    }

    .pager {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 18px;
      gap: 12px;
    }
  `]
})
export class ShortenComponent implements OnInit {
  originalUrl = '';
  result = signal<ShortUrlRecord | null>(null);
  error = signal<string | null>(null);
  loading = signal(false);
  deleting = signal<string | null>(null);

  history = signal<ShortUrlRecord[]>([]);
  page = signal(1);
  readonly pageSize = 50;

  private readonly apiBase = 'http://localhost:8085';

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.history().length / this.pageSize));
  }

  get pagedHistory(): ShortUrlRecord[] {
    const start = (this.page() - 1) * this.pageSize;
    return this.history().slice(start, start + this.pageSize);
  }

  constructor(
    private readonly http: HttpClient,
    private readonly state: StateService
  ) {}

  ngOnInit(): void {
    this.state.touch();
    this.loadHistory();
  }

  shorten(): void {
    this.loading.set(true);
    this.error.set(null);
    this.result.set(null);

    this.http.post<ShortUrlRecord>(`${this.apiBase}/api/v1/urls`, {
      originalUrl: this.originalUrl
    }).subscribe({
      next: (res) => {
        const updated = this.state.upsert(res);
        this.result.set(res);
        this.history.set(updated);
        this.originalUrl = '';
        this.page.set(1);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.detail || err.error?.error || err.message || 'Request failed');
        this.loading.set(false);
      }
    });
  }

  loadHistory(): void {
    this.state.touch();

    const cached = this.state.getAll();
    this.history.set(cached);

    this.http
      .get<ShortUrlRecord[]>(`${this.apiBase}/api/v1/urls`)
      .pipe(
        catchError(() => this.http.get<ShortUrlRecord[]>(`${this.apiBase}/api/v1/urls?page=1&limit=${this.pageSize}`)),
        catchError(() => of([] as ShortUrlRecord[]))
      )
      .subscribe({
        next: (items) => {
          const hydrated = this.state.hydrateFromServer(items);
          this.history.set(hydrated);
          this.ensureValidPage();
        },
        error: () => {
          this.history.set(this.state.getAll());
          this.ensureValidPage();
        }
      });
  }

  goToPage(nextPage: number): void {
    const max = this.totalPages;
    this.page.set(Math.min(Math.max(1, nextPage), max));
  }

  deleteLink(shortCode: string): void {
    this.deleting.set(shortCode);

    const deleteUrl = `${this.apiBase}/api/v1/urls/${encodeURIComponent(shortCode)}`;
    const alternateDeleteUrl = `${this.apiBase}/api/v1/urls?shortCode=${encodeURIComponent(shortCode)}`;

    this.http
      .delete(deleteUrl)
      .pipe(
        catchError(() => this.http.delete(alternateDeleteUrl))
      )
      .subscribe({
        next: () => {
          const remaining = this.state.remove(shortCode);
          this.history.set(remaining);
          this.ensureValidPage();
          this.deleting.set(null);
        },
        error: () => {
          const remaining = this.state.remove(shortCode);
          this.history.set(remaining);
          this.ensureValidPage();
          this.deleting.set(null);
        }
      });
  }

  private ensureValidPage(): void {
    const maxPage = this.totalPages;
    if (this.page() > maxPage) {
      this.page.set(maxPage);
    }
  }
}
