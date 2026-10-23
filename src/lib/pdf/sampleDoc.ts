import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export async function createSamplePdfDocument(): Promise<{ arrayBuffer: ArrayBuffer; fileName: string }> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const sampleEmployees = [
    { name: 'Budi Santoso', nik: '320101900101', role: 'Staff Administrasi', salary: 'Rp 6.500.000', period: 'Oktober 2026' },
    { name: 'Siti Aminah', nik: '320101910202', role: 'Akuntan Keuangan', salary: 'Rp 7.800.000', period: 'Oktober 2026' },
    { name: 'Ahmad Fauzi', nik: '320101920303', role: 'Software Engineer', salary: 'Rp 12.000.000', period: 'Oktober 2026' },
    { name: 'Dewi Lestari', nik: '320101930404', role: 'HR Specialist', salary: 'Rp 8.200.000', period: 'Oktober 2026' },
    { name: 'Rizky Pratama', nik: '320101940505', role: 'Desainer Produk', salary: 'Rp 8.500.000', period: 'Oktober 2026' },
  ];

  for (let i = 0; i < sampleEmployees.length; i++) {
    const emp = sampleEmployees[i];
    const page = pdfDoc.addPage([595, 842]); // A4
    const { width, height } = page.getSize();

    // Background header accent
    page.drawRectangle({
      x: 0,
      y: height - 100,
      width: width,
      height: 100,
      color: rgb(0.08, 0.12, 0.22),
    });

    // Company Title
    page.drawText('PT NUSANTARA JAYA ABADI', {
      x: 50,
      y: height - 50,
      size: 18,
      font: fontBold,
      color: rgb(1, 1, 1),
    });

    page.drawText('SLIP GAJI KARYAWAN', {
      x: 50,
      y: height - 75,
      size: 12,
      font: fontRegular,
      color: rgb(0.38, 0.65, 0.98),
    });

    // Document Details Box
    page.drawRectangle({
      x: 50,
      y: height - 310,
      width: width - 100,
      height: 180,
      borderColor: rgb(0.85, 0.88, 0.92),
      borderWidth: 1,
      color: rgb(0.98, 0.99, 1),
    });

    const labelX = 75;
    const valueX = 220;
    let currentY = height - 160;

    const fields = [
      { label: 'Nama:', value: emp.name },
      { label: 'NIK:', value: emp.nik },
      { label: 'Jabatan:', value: emp.role },
      { label: 'Periode:', value: emp.period },
      { label: 'Gaji Bersih:', value: emp.salary },
    ];

    for (const field of fields) {
      page.drawText(field.label, {
        x: labelX,
        y: currentY,
        size: 12,
        font: fontBold,
        color: rgb(0.2, 0.25, 0.35),
      });

      page.drawText(field.value, {
        x: valueX,
        y: currentY,
        size: 12,
        font: fontRegular,
        color: rgb(0.1, 0.1, 0.1),
      });

      currentY -= 28;
    }

    // Page indicator at footer
    page.drawText(`Halaman ${i + 1} dari ${sampleEmployees.length} • Dicetak Otomatis oleh Sistem HRD`, {
      x: 50,
      y: 50,
      size: 9,
      font: fontRegular,
      color: rgb(0.5, 0.55, 0.65),
    });
  }

  const pdfBytes = await pdfDoc.save();
  return {
    arrayBuffer: pdfBytes.buffer as ArrayBuffer,
    fileName: 'Contoh-Slip-Gaji-Karyawan.pdf',
  };
}
