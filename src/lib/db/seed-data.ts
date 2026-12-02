/** Kategori default beserta kata kunci umum bahasa Indonesia. Data murni. */
import type { CategoryType } from '../parser/types';

export interface DefaultCategory {
	name: string;
	type: CategoryType;
	icon: string;
	color: string;
	keywords: string[];
	isFallback?: boolean;
}

export const DEFAULT_CATEGORIES: DefaultCategory[] = [
	{
		name: 'Makan',
		type: 'expense',
		icon: '🍜',
		color: '#f97316',
		keywords: [
			'makan', 'makanan', 'sarapan', 'makan siang', 'makan malam', 'nasi', 'bakso', 'mie', 'mi ayam',
			'soto', 'sate', 'ayam', 'geprek', 'padang', 'warteg', 'warung', 'kopi', 'ngopi', 'teh', 'es teh',
			'jajan', 'snack', 'cemilan', 'camilan', 'gorengan', 'roti', 'martabak', 'seblak', 'gofood',
			'grabfood', 'shopeefood', 'resto', 'restoran', 'kafe', 'cafe', 'minum', 'minuman', 'boba',
			'pizza', 'burger', 'kfc', 'mcd', 'lunch', 'dinner', 'breakfast', 'galon', 'buah', 'katering'
		]
	},
	{
		name: 'Transportasi',
		type: 'expense',
		icon: '🚗',
		color: '#3b82f6',
		keywords: [
			'transport', 'transportasi', 'bensin', 'pertalite', 'pertamax', 'solar', 'bbm', 'spbu', 'parkir',
			'tol', 'etoll', 'e-toll', 'ojek', 'ojol', 'gojek', 'goride', 'gocar', 'grab', 'grabbike', 'grabcar',
			'maxim', 'taksi', 'taxi', 'angkot', 'bus', 'busway', 'transjakarta', 'krl', 'commuter', 'mrt',
			'lrt', 'kereta', 'tiket kereta', 'pesawat', 'tiket pesawat', 'travel', 'servis motor',
			'servis mobil', 'bengkel', 'ganti oli', 'oli', 'ban', 'cuci motor', 'cuci mobil'
		]
	},
	{
		name: 'Belanja',
		type: 'expense',
		icon: '🛍️',
		color: '#ec4899',
		keywords: [
			'belanja', 'belanjaan', 'baju', 'kaos', 'celana', 'sepatu', 'sandal', 'tas', 'jaket', 'pakaian',
			'shopee', 'tokopedia', 'lazada', 'tiktok shop', 'blibli', 'indomaret', 'alfamart', 'supermarket',
			'minimarket', 'pasar', 'sayur', 'sabun', 'sampo', 'shampo', 'odol', 'pasta gigi', 'deterjen',
			'tisu', 'skincare', 'kosmetik', 'gadget', 'hp', 'charger', 'aksesoris', 'perabot', 'kado'
		]
	},
	{
		name: 'Tagihan',
		type: 'expense',
		icon: '🧾',
		color: '#eab308',
		keywords: [
			'tagihan', 'listrik', 'token', 'token listrik', 'pln', 'air', 'pdam', 'internet', 'wifi',
			'indihome', 'pulsa', 'kuota', 'paket data', 'telepon', 'bpjs', 'asuransi', 'cicilan', 'kredit',
			'angsuran', 'kpr', 'sewa', 'kos', 'kost', 'kontrakan', 'iuran', 'ipl', 'pajak', 'pbb', 'langganan',
			'arisan', 'paylater', 'kartu kredit'
		]
	},
	{
		name: 'Hiburan',
		type: 'expense',
		icon: '🎮',
		color: '#a855f7',
		keywords: [
			'hiburan', 'nonton', 'bioskop', 'film', 'xxi', 'cgv', 'netflix', 'spotify', 'youtube premium',
			'disney', 'vidio', 'game', 'games', 'steam', 'top up game', 'diamond', 'konser', 'karaoke',
			'liburan', 'wisata', 'rekreasi', 'hotel', 'staycation', 'main', 'hobi', 'nongkrong', 'tiket konser'
		]
	},
	{
		name: 'Kesehatan',
		type: 'expense',
		icon: '💊',
		color: '#ef4444',
		keywords: [
			'kesehatan', 'obat', 'apotek', 'apotik', 'dokter', 'klinik', 'rumah sakit', 'rs', 'puskesmas',
			'vitamin', 'suplemen', 'periksa', 'cek darah', 'lab', 'gigi', 'dokter gigi', 'kacamata', 'masker',
			'gym', 'fitness', 'olahraga', 'pijat', 'urut', 'terapi'
		]
	},
	{
		name: 'Pendidikan',
		type: 'expense',
		icon: '📚',
		color: '#14b8a6',
		keywords: [
			'pendidikan', 'sekolah', 'spp', 'kuliah', 'ukt', 'semester', 'les', 'kursus', 'bimbel', 'buku',
			'alat tulis', 'atk', 'fotokopi', 'print', 'seminar', 'pelatihan', 'workshop', 'kelas online',
			'udemy', 'sertifikasi', 'uang buku', 'uang gedung', 'seragam'
		]
	},
	{
		name: 'Gaji',
		type: 'income',
		icon: '💰',
		color: '#10b981',
		keywords: [
			'gaji', 'gajian', 'salary', 'upah', 'honor', 'honorarium', 'bonus', 'thr', 'insentif', 'lembur',
			'tunjangan', 'komisi', 'fee', 'freelance', 'proyek', 'project', 'payroll'
		]
	},
	{
		name: 'Lainnya',
		type: 'both',
		icon: '📦',
		color: '#64748b',
		keywords: [],
		isFallback: true
	}
];
