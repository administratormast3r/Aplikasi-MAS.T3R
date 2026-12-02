import { LocationRoom } from '../types/inventory';

export type CleanlinessTemplateId =
  | 'kelas'
  | 'lab-komputer'
  | 'lab-ipa'
  | 'perpustakaan'
  | 'kantor'
  | 'uks'
  | 'toilet'
  | 'ibadah'
  | 'aula'
  | 'gudang'
  | 'umum';

export interface CleanlinessChecklistTemplate {
  id: CleanlinessTemplateId;
  label: string;
  shortLabel: string;
  bannerLabel: string;
  defaultRoomNote: string;
  items: string[];
}

export const CLEANLINESS_TEMPLATES: CleanlinessChecklistTemplate[] = [
  {
    id: 'kelas',
    label: 'Ruang Kelas / Pembelajaran',
    shortLabel: 'Ruang Kelas',
    bannerLabel: 'Ruang Kelas & Pembelajaran',
    defaultRoomNote:
      'Jaga kebersihan lantai, meja-kursi siswa, papan tulis, dan pastikan perangkat KBM mati usai pelajaran.',
    items: [
      'Menyapu dan mengepel lantai ruang kelas hingga kolong meja siswa',
      'Membersihkan kaca jendela, kusen, ambang jendela, dan daun pintu',
      'Membersihkan papan tulis, penghapus, dan menata rapi meja-kursi',
      'Mengosongkan tempat sampah kelas dan mengganti kantong plastik',
      'Membersihkan debu lemari kelas, rak buku, serta sudut dinding',
      'Memeriksa filter AC/kipas angin, ventilasi, dan kerapian kabel proyektor',
      'Memastikan proyektor, AC, lampu padam dan pintu-jendela terkunci usai KBM',
    ],
  },
  {
    id: 'lab-komputer',
    label: 'Laboratorium Komputer / TI / Bahasa',
    shortLabel: 'Lab Komputer / TI',
    bannerLabel: 'Laboratorium Komputer & Multimedia',
    defaultRoomNote:
      'Jaga area bebas debu dan kelembapan, larang makanan/minuman di meja praktik, dan matikan UPS/PC selesai digunakan.',
    items: [
      'Menyapu dan mengepel lantai bebas debu tanpa membasahi jalur kabel',
      'Mengelap monitor, PC/CPU, keyboard, mouse, dan meja dengan kain kering',
      'Merapikan kursi praktik serta jalur kabel listrik, LAN, dan stopkontak',
      'Membersihkan kaca jendela, pintu kedap debu, dan merapikan tirai/gorden',
      'Mengosongkan tempat sampah dan memastikan meja PC bebas sisa makanan',
      'Memeriksa suhu AC, kebersihan filter AC, dan ventilasi rak server/switch',
      'Memastikan seluruh PC, UPS, proyektor, AC, lampu padam dan lab terkunci',
    ],
  },
  {
    id: 'lab-ipa',
    label: 'Laboratorium IPA / Sains / Praktikum',
    shortLabel: 'Lab IPA / Sains',
    bannerLabel: 'Laboratorium IPA & Ruang Praktikum',
    defaultRoomNote:
      'Utamakan keselamatan kerja (K3), kebersihan meja & wastafel praktikum, serta penguncian lemari bahan/alat.',
    items: [
      'Menyapu dan mengepel lantai lab agar bebas tumpahan cairan & pecahan kaca',
      'Membersihkan meja praktikum, bak cuci/wastafel, dan memastikan keran rapat',
      'Menata alat peraga/gelas kimia dan memastikan wadah bahan tertutup rapat',
      'Membersihkan lemari alat, meja demonstrasi guru, kaca, dan pintu ruangan',
      'Mengosongkan tempat sampah dan memilah limbah sisa praktikum dengan aman',
      'Memeriksa exhaust fan/ventilasi serta kesiapan akses kotak P3K dan APAR',
      'Memastikan sumber gas, keran air, pemanas, lampu/AC padam dan lab terkunci',
    ],
  },
  {
    id: 'perpustakaan',
    label: 'Perpustakaan & Ruang Baca',
    shortLabel: 'Perpustakaan',
    bannerLabel: 'Perpustakaan & Pusat Sumber Belajar',
    defaultRoomNote:
      'Jaga kerapian koleksi buku, bebas debu dan kelembapan, serta larang makanan/minuman di area rak.',
    items: [
      'Menyapu/mengepel lantai sirkulasi dan membersihkan debu karpet pojok baca',
      'Membersihkan debu rak buku serta menata kembali buku sesuai klasifikasi',
      'Mengelap dan merapikan meja baca, kursi pengunjung, dan meja pustakawan',
      'Membersihkan kaca jendela, pintu masuk, komputer katalog, dan scanner QR',
      'Mengosongkan tempat sampah dan memastikan area buku bebas makanan/minuman',
      'Memeriksa pencahayaan lampu baca, filter AC/kipas, dan kelembapan ruang',
      'Memastikan PC sirkulasi, lampu, AC padam serta jendela dan pintu terkunci',
    ],
  },
  {
    id: 'kantor',
    label: 'Kantor / Ruang Guru / Tata Usaha / Rapat',
    shortLabel: 'Kantor / R. Guru / TU',
    bannerLabel: 'Ruang Kantor, Guru & Administrasi',
    defaultRoomNote:
      'Jaga kerapian meja kerja, dokumen arsip administrasi, perangkat cetak, dan kenyamanan ruang tamu.',
    items: [
      'Menyapu dan mengepel lantai ruang kerja serta area meja tamu/sofa',
      'Merapikan meja kerja, berkas dokumen, buku agenda, dan lemari arsip',
      'Membersihkan debu PC/laptop, printer, mesin fotokopi, telepon, & dispenser',
      'Mengelap kaca jendela, partisi, pintu ruangan, dan papan informasi kerja',
      'Mengosongkan tempat sampah di tiap sudut meja kerja dan mengganti plastik',
      'Memeriksa filter AC/kipas angin serta merapikan kabel listrik dan jaringan',
      'Memastikan printer, dispenser, AC, lampu padam serta arsip & pintu terkunci',
    ],
  },
  {
    id: 'uks',
    label: 'UKS / Ruang Kesehatan Sekolah',
    shortLabel: 'Ruang UKS',
    bannerLabel: 'Unit Kesehatan Sekolah (UKS)',
    defaultRoomNote:
      'Wajib menjaga higienitas tinggi, ketersediaan perlengkapan P3K bersih, dan pemisahan tempat sampah tertutup.',
    items: [
      'Menyapu dan mengepel lantai dengan cairan disinfektan hingga higienis',
      'Membersihkan ranjang periksa, merapikan bantal/selimut, & mengganti sprei',
      'Mengecek kerapian dan masa berlaku obat pada kotak P3K serta lemari obat',
      'Membersihkan wastafel, cermin, kaca jendela, serta mengisi sabun & tisu',
      'Mengosongkan tempat sampah tertutup (memilah sampah medis ringan & umum)',
      'Memeriksa sirkulasi udara, kebersihan filter AC/ventilasi, & pencahayaan',
      'Memastikan lemari obat terkunci aman serta lampu dan AC padam usai tugas',
    ],
  },
  {
    id: 'toilet',
    label: 'Toilet / Kamar Mandi / Area Sanitasi',
    shortLabel: 'Toilet / Sanitasi',
    bannerLabel: 'Toilet & Area Sanitasi Sekolah',
    defaultRoomNote:
      'Pastikan lantai kering tidak licin, bebas bau, saluran lancar, serta sabun & ketersediaan air terjaga.',
    items: [
      'Menyikat dan mengepel lantai toilet agar bersih, kesat, dan tidak licin',
      'Membersihkan kloset, urinoir, bak air, dan memastikan saluran tidak mampat',
      'Mengelap wastafel, cermin, keran air, serta mengecek kebocoran pipa/keran',
      'Mengisi ulang sabun cuci tangan, tisu (bila ada), dan pewangi ruangan',
      'Membersihkan dinding keramik, daun pintu, serta memeriksa grendel/kunci',
      'Mengosongkan tempat sampah tertutup dan mengganti kantong plastik harian',
      'Memeriksa exhaust fan, ventilasi udara, lampu penerangan, & matikan keran',
    ],
  },
  {
    id: 'ibadah',
    label: 'Ruang Ibadah (Kapel / Mushola / Doa)',
    shortLabel: 'Ruang Ibadah',
    bannerLabel: 'Ruang Ibadah & Pembinaan Rohani',
    defaultRoomNote:
      'Jaga kesucian, ketenangan, keharuman karpet/bangku, kebersihan area wudhu/cuci kaki, dan kerapian rak alas kaki.',
    items: [
      'Menyapu, mengepel lantai, & membersihkan karpet/sajadah atau bangku ibadah',
      'Mengelap altar/mimbar serta menata kitab suci dan perlengkapan doa',
      'Membersihkan area tempat wudhu/cuci kaki dan menjaga lantai tidak licin',
      'Merapikan rak sepatu/sandal di luar pintu serta membersihkan keset kaki',
      'Mengelap kaca jendela, pintu, kipas/AC, dan merapikan mikrofon/audio',
      'Mengosongkan tempat sampah di area luar ruang ibadah setiap hari',
      'Memastikan tata suara, kipas/AC, lampu padam dan pintu ruang terkunci aman',
    ],
  },
  {
    id: 'aula',
    label: 'Aula / GOR / Ruang Seni / Olahraga',
    shortLabel: 'Aula / Seni / GOR',
    bannerLabel: 'Aula, GOR & Ruang Kesenian',
    defaultRoomNote:
      'Pastikan lantai utama aman, peralatan olahraga/musik tertata kembali di rak, dan jalur evakuasi tidak terhalang.',
    items: [
      'Menyapu dan mengepel lantai utama, panggung, serta area selasar/tribun',
      'Merapikan peralatan olahraga/musik/kursi susun kembali ke tempatnya',
      'Mengelap meja operator, podium, kaca jendela, dan merapikan tirai',
      'Memeriksa kerapian kabel sound system, mixer audio, serta proyektor aula',
      'Mengosongkan seluruh tempat sampah besar di area dalam dan pintu masuk',
      'Memeriksa kipas/AC/blower dan memastikan jalur evakuasi serta APAR bebas',
      'Memastikan panel audio, lampu sorot, AC padam serta seluruh pintu terkunci',
    ],
  },
  {
    id: 'gudang',
    label: 'Gudang / Ruang Penyimpanan Sarpras',
    shortLabel: 'Gudang Sarpras',
    bannerLabel: 'Gudang & Penyimpanan Inventaris',
    defaultRoomNote:
      'Jaga ruangan tetap kering bebas hama, lorong akses lapang, barang tersusun berlabel, dan aman dari risiko api.',
    items: [
      'Menyapu lantai gudang dan memeriksa bebas hama (tikus, rayap, serangga)',
      'Menata stok barang dan perlengkapan di rak/palet sesuai kode & label',
      'Memisahkan barang layak pakai dengan barang rusak/siap hapus secara rapi',
      'Membersihkan debu rak penyimpanan dan menjaga lorong akses tetap lapang',
      'Memeriksa ventilasi/exhaust agar gudang kering dan tidak lembap/berjamur',
      'Mengosongkan sampah kemasan/kardus bekas agar tidak menumpuk di lorong',
      'Memastikan akses APAR mudah, listrik/lampu padam, & gembok/pintu terkunci',
    ],
  },
  {
    id: 'umum',
    label: 'Ruangan Umum / Lainnya',
    shortLabel: 'Ruangan Umum',
    bannerLabel: 'Fasilitas Umum & Ruang Penunjang',
    defaultRoomNote:
      'Jaga kebersihan, kerapian perlengkapan, sirkulasi udara, dan keamanan perangkat di dalam ruangan.',
    items: [
      'Menyapu dan mengepel lantai seluruh sudut ruangan hingga bersih & kesat',
      'Membersihkan kaca jendela, kusen, dinding jangkauan tangan, & daun pintu',
      'Merapikan meja, kursi, rak/lemari, dan perlengkapan yang ada di ruangan',
      'Mengosongkan tempat sampah harian dan mengganti kantong plastik baru',
      'Membersihkan filter AC, kipas angin, serta kisi-kisi ventilasi udara',
      'Merapikan kabel perangkat elektronik serta memastikan area aman dari air',
      'Memastikan peralatan/pintu terkunci serta lampu dan AC padam usai dipakai',
    ],
  },
];

const TEMPLATE_MAP = new Map<CleanlinessTemplateId, CleanlinessChecklistTemplate>(
  CLEANLINESS_TEMPLATES.map((t) => [t.id, t])
);

export function getCleanlinessTemplateById(
  id?: CleanlinessTemplateId | string | null
): CleanlinessChecklistTemplate {
  if (id && TEMPLATE_MAP.has(id as CleanlinessTemplateId)) {
    return TEMPLATE_MAP.get(id as CleanlinessTemplateId)!;
  }
  return TEMPLATE_MAP.get('umum')!;
}

/**
 * Automatically detects the most suitable cleanliness checklist template
 * based on the room's name, category, and notes.
 */
export function detectChecklistTemplateForRoom(
  room?: Pick<LocationRoom, 'name' | 'category' | 'notes'> | null
): CleanlinessChecklistTemplate {
  if (!room) return getCleanlinessTemplateById('umum');

  const nameLower = (room.name || '').toLowerCase();
  const catLower = (room.category || '').toLowerCase();
  const notesLower = (room.notes || '').toLowerCase();
  const combined = `${nameLower} ${catLower} ${notesLower}`;

  if (
    /\b(toilet|wc|kamar mandi|sanitasi|peturasan|urinoir)\b/.test(combined)
  ) {
    return getCleanlinessTemplateById('toilet');
  }

  if (/\b(uks|kesehatan|klinik|medis|periksa)\b/.test(combined)) {
    return getCleanlinessTemplateById('uks');
  }

  if (/\b(kapel|mushola|musala|masjid|ruang doa|ibadah|rohani)\b/.test(combined)) {
    return getCleanlinessTemplateById('ibadah');
  }

  if (
    /\b(lab|laboratorium)\b/.test(combined) &&
    /\b(komputer|tik|informatika|multimedia|bahasa|cbt|server|jaringan|coding|ti)\b/.test(
      combined
    )
  ) {
    return getCleanlinessTemplateById('lab-komputer');
  }

  if (
    /\b(komputer|server|multimedia|cbt|lab\s*ti|lab\s*kom)\b/.test(nameLower)
  ) {
    return getCleanlinessTemplateById('lab-komputer');
  }

  if (
    /\b(ipa|kimia|fisika|biologi|sains|praktikum)\b/.test(combined) ||
    catLower.includes('laboratorium') ||
    /\blab\b/.test(nameLower)
  ) {
    return getCleanlinessTemplateById('lab-ipa');
  }

  if (
    catLower.includes('perpustakaan') ||
    /\b(perpustakaan|perpus|pustaka|ruang baca|literasi)\b/.test(combined)
  ) {
    return getCleanlinessTemplateById('perpustakaan');
  }

  if (
    catLower.includes('gudang') ||
    /\b(gudang|penyimpanan|logistik|arsip barang)\b/.test(combined)
  ) {
    return getCleanlinessTemplateById('gudang');
  }

  if (
    /\b(aula|gor|olahraga|seni|musik|tari|teater|auditorium|hall|serbaguna)\b/.test(
      combined
    )
  ) {
    return getCleanlinessTemplateById('aula');
  }

  if (
    catLower.includes('kantor') ||
    /\b(kantor|guru|tata usaha|kepala sekolah|kepsek|wakasek|rapat|meeting|yayasan|konseling|bk|lobi|tamu|resepsionis|satpam|pos)\b/.test(
      combined
    )
  ) {
    return getCleanlinessTemplateById('kantor');
  }

  if (
    catLower.includes('kelas') ||
    /\b(kelas|class|ruang belajar)\b/.test(combined)
  ) {
    return getCleanlinessTemplateById('kelas');
  }

  return getCleanlinessTemplateById('umum');
}
