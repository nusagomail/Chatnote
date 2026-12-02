/** Tema terang/gelap. Disimpan di localStorage agar diterapkan sebelum render. */
import { settingsRepo, SETTING_KEYS } from '../db';

export type ThemePref = 'light' | 'dark' | 'system';
const LS_KEY = 'chatnote-theme';

function readLocal(): ThemePref {
	try {
		const v = localStorage.getItem(LS_KEY);
		return v === 'light' || v === 'dark' ? v : 'system';
	} catch {
		return 'system';
	}
}

function systemDark(): boolean {
	return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches;
}

class ThemeStore {
	pref = $state<ThemePref>('system');
	isDark = $state(false);

	init() {
		this.pref = readLocal();
		this.apply();
		if (typeof matchMedia !== 'undefined') {
			matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => this.apply());
		}
	}

	set(pref: ThemePref) {
		this.pref = pref;
		try {
			if (pref === 'system') localStorage.removeItem(LS_KEY);
			else localStorage.setItem(LS_KEY, pref);
		} catch {
			/* abaikan */
		}
		this.apply();
		void settingsRepo.setValue(SETTING_KEYS.theme, pref);
	}

	private apply() {
		this.isDark = this.pref === 'dark' || (this.pref === 'system' && systemDark());
		document.documentElement.classList.toggle('dark', this.isDark);
		document.querySelector('meta[name="theme-color"]')?.setAttribute('content', this.isDark ? '#020617' : '#059669');
	}
}

export const theme = new ThemeStore();
