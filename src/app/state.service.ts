import { Injectable } from '@angular/core';

export interface ShortUrlRecord {
  shortCode: string;
  shortUrl: string;
  originalUrl: string;
  createdAt: string;
  clickCount: number;
  expiresAt?: number;
  lastAccessedAt?: number;
}

interface PersistedState {
  lastAccessedAt: number;
  items: ShortUrlRecord[];
}

@Injectable({
  providedIn: 'root'
})
export class StateService {
  private readonly storageKey = 'shortener-client-cache-v1';
  private readonly monthMs = 30 * 24 * 60 * 60 * 1000;

  touch(): void {
    const state = this.readState();
    const now = Date.now();

    state.lastAccessedAt = now;
    state.items = state.items.map((item) => ({
      ...item,
      lastAccessedAt: now,
      expiresAt: typeof item.expiresAt === 'number' ? item.expiresAt : now + this.monthMs
    }));

    this.writeState(state);
  }

  getAll(): ShortUrlRecord[] {
    return this.readState().items;
  }

  upsert(item: ShortUrlRecord): ShortUrlRecord[] {
    const state = this.readState();
    const now = Date.now();

    const normalized: ShortUrlRecord = {
      ...item,
      expiresAt: typeof item.expiresAt === 'number' ? item.expiresAt : now + this.monthMs,
      lastAccessedAt: now
    };

    const index = state.items.findIndex((entry) => entry.shortCode === normalized.shortCode);

    if (index >= 0) {
      state.items[index] = normalized;
    } else {
      state.items.unshift(normalized);
    }

    state.lastAccessedAt = now;
    this.writeState(state);

    return state.items;
  }

  remove(shortCode: string): ShortUrlRecord[] {
    const state = this.readState();
    const now = Date.now();

    state.items = state.items.filter((item) => item.shortCode !== shortCode);
    state.lastAccessedAt = now;

    this.writeState(state);
    return state.items;
  }

  hydrateFromServer(items: ShortUrlRecord[] = []): ShortUrlRecord[] {
    const now = Date.now();
    const normalized = items.map((item) => ({
      ...item,
      expiresAt: typeof item.expiresAt === 'number' ? item.expiresAt : now + this.monthMs,
      lastAccessedAt: now
    }));

    const state: PersistedState = {
      lastAccessedAt: now,
      items: normalized
    };

    this.writeState(state);
    return normalized;
  }

  clear(): void {
    localStorage.removeItem(this.storageKey);
  }

  private readState(): PersistedState {
    const raw = localStorage.getItem(this.storageKey);

    if (!raw) {
      return { lastAccessedAt: Date.now(), items: [] };
    }

    try {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const now = Date.now();
      const lastAccessedAt = typeof parsed.lastAccessedAt === 'number' ? parsed.lastAccessedAt : now;

      if (now - lastAccessedAt > this.monthMs) {
        return { lastAccessedAt: now, items: [] };
      }

      const items = Array.isArray(parsed.items)
        ? parsed.items.filter((item) => {
            const expiresAt = typeof item.expiresAt === 'number' ? item.expiresAt : now + this.monthMs;
            return expiresAt > now;
          })
        : [];

      return {
        lastAccessedAt: now,
        items
      };
    } catch {
      return { lastAccessedAt: Date.now(), items: [] };
    }
  }

  private writeState(state: PersistedState): void {
    const now = Date.now();
    const activeItems = (state.items ?? []).filter((item) => {
      const expiresAt = typeof item.expiresAt === 'number' ? item.expiresAt : (state.lastAccessedAt ?? now) + this.monthMs;
      return expiresAt > now;
    });

    const nextState: PersistedState = {
      lastAccessedAt: now,
      items: activeItems
    };

    localStorage.setItem(this.storageKey, JSON.stringify(nextState));
  }
}

