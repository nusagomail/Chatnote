/** Notifikasi singkat di bawah layar, opsional dengan tombol aksi (mis. Urungkan). */
export interface Toast {
	id: number;
	text: string;
	action?: { label: string; run: () => void | Promise<void> };
}

class ToastStore {
	items = $state<Toast[]>([]);
	private seq = 0;

	show(text: string, action?: Toast['action'], ms = 4000) {
		const id = ++this.seq;
		this.items = [...this.items.slice(-2), { id, text, action }];
		setTimeout(() => this.dismiss(id), ms);
	}

	dismiss(id: number) {
		this.items = this.items.filter((t) => t.id !== id);
	}
}

export const toast = new ToastStore();
