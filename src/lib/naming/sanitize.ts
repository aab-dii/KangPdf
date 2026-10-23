/**
 * Membersihkan nama file dari karakter terlarang sistem berkas Windows/Linux/macOS
 * dan membatasi panjang nama file.
 */
export function sanitizeFileName(name: string, maxLength = 120): string {
  if (!name) return 'dokumen';

  // Karakter terlarang di Windows & Unix: / \ : * ? " < > | dan karakter kontrol ASCII
  let cleaned = name.replace(/[/\\:*?"<>|\x00-\x1F]/g, ' ');

  // Ganti spasi/whitespace berlebih dengan satu spasi
  cleaned = cleaned.replace(/\s+/g, ' ').trim();

  // Hapus titik di awal atau akhir nama file
  cleaned = cleaned.replace(/^\.+|\.+$/g, '').trim();

  if (!cleaned) {
    cleaned = 'dokumen';
  }

  // Potong sesuai batas panjang maksimum
  if (cleaned.length > maxLength) {
    cleaned = cleaned.substring(0, maxLength).trim();
  }

  return cleaned;
}
