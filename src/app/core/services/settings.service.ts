import { Injectable, signal } from '@angular/core';

export interface AppSettings {
  notifications: {
    careGapAlerts: boolean;
    abstractionAlerts: boolean;
    systemAnnouncements: boolean;
  };
  display: {
    defaultLandingPage: string;
    compactMode: boolean;
  };
}

export const DEFAULT_SETTINGS: AppSettings = {
  notifications: { careGapAlerts: true, abstractionAlerts: true, systemAnnouncements: true },
  display: { defaultLandingPage: '/dashboard', compactMode: false },
};

const STORAGE_KEY = 'mm_settings';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly settings = signal<AppSettings>(this.load());

  save(s: AppSettings): void {
    this.settings.set(s);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  }

  private load(): AppSettings {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_SETTINGS);
      const parsed = JSON.parse(raw);
      return {
        notifications: { ...DEFAULT_SETTINGS.notifications, ...parsed.notifications },
        display:       { ...DEFAULT_SETTINGS.display,       ...parsed.display },
      };
    } catch {
      return structuredClone(DEFAULT_SETTINGS);
    }
  }
}
