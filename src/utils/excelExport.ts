import { JastipItem } from '../types/jastip';

export async function exportJastipToExcel(items: JastipItem[], filename = 'Laporan_JastipGo_2026.xlsx') {
  const XLSX = await import('xlsx');
  // Format data for sheet
  const rows: Array<Record<string, string | number>> = items.map((item, index) => {
    const statusLabels: Record<string, string> = {
      OPEN_PO: 'Buka PO (Menunggu Pembelian)',
      PURCHASED: 'Sudah Dibeli di Toko Asal',
      SHIPPED_INTL: 'Pengiriman Internasional',
      CUSTOMS: 'Proses Bea Cukai',
      LOCAL_TRANSIT: 'Pengiriman Lokal',
      COMPLETED: 'Selesai & Diterima',
      CANCELLED: 'Dibatalkan',
    };

    return {
      'No': index + 1,
      'Kode Order': item.orderCode,
      'Tanggal': new Date(item.createdAt).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' }),
      'Nama Barang Titipan': item.itemName,
      'Kategori': item.category,
      'Negara Asal': item.country,
      'Toko Asal': item.storeName,
      'Nama Pembeli': item.customerName,
      'Kontak (Masked)': item.customerPhone ? item.customerPhone.replace(/(\d{4})-(\d{4})-(\d+)/, '$1-****-$3') : '-',
      'Mata Uang': item.originalCurrency,
      'Harga Asli': item.originalPrice,
      'Kurs (IDR)': item.exchangeRate,
      'Harga (IDR)': item.priceInIdr,
      'Jumlah': item.quantity,
      'Fee Jastip (IDR)': item.jastipFee * item.quantity,
      'Pajak/Bea Cukai (IDR)': item.taxEstimate,
      'Total Bayar (IDR)': item.totalPriceIdr * item.quantity,
      'Status': statusLabels[item.status] || item.status,
      'Nomor Resi': item.trackingNumber || '-',
      'Catatan': item.notes || '-'
    };
  });

  // Calculate totals
  const totalOmset = items.reduce((acc, it) => acc + (it.totalPriceIdr * it.quantity), 0);
  const totalFeeProfit = items.reduce((acc, it) => acc + (it.jastipFee * it.quantity), 0);

  // Add summary rows at bottom
  rows.push({
    'No': 'TOTAL' as unknown as number,
    'Kode Order': `${items.length} Pesanan`,
    'Tanggal': '',
    'Nama Barang Titipan': '',
    'Kategori': '',
    'Negara Asal': '',
    'Toko Asal': '',
    'Nama Pembeli': '',
    'Kontak (Masked)': '',
    'Mata Uang': '',
    'Harga Asli': 0,
    'Kurs (IDR)': 0,
    'Harga (IDR)': 0,
    'Jumlah': items.reduce((acc, it) => acc + it.quantity, 0),
    'Fee Jastip (IDR)': totalFeeProfit,
    'Pajak/Bea Cukai (IDR)': items.reduce((acc, it) => acc + it.taxEstimate, 0),
    'Total Bayar (IDR)': totalOmset,
    'Status': 'RINGKASAN AKHIR',
    'Nomor Resi': '',
    'Catatan': `Exported at: ${new Date().toLocaleString('id-ID')}`
  });

  // Create worksheet
  const worksheet = XLSX.utils.json_to_sheet(rows);

  // Set column widths
  worksheet['!cols'] = [
    { wch: 5 },  // No
    { wch: 18 }, // Kode Order
    { wch: 14 }, // Tanggal
    { wch: 32 }, // Nama Barang
    { wch: 20 }, // Kategori
    { wch: 18 }, // Negara
    { wch: 24 }, // Toko Asal
    { wch: 22 }, // Pembeli
    { wch: 16 }, // Kontak
    { wch: 10 }, // Mata Uang
    { wch: 12 }, // Harga Asli
    { wch: 12 }, // Kurs
    { wch: 16 }, // Harga IDR
    { wch: 8 },  // Qty
    { wch: 16 }, // Fee Jastip
    { wch: 16 }, // Pajak
    { wch: 18 }, // Total Bayar
    { wch: 25 }, // Status
    { wch: 20 }, // Resi
    { wch: 30 }  // Catatan
  ];

  // Create workbook
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Laporan Jastip');

  // Trigger download
  XLSX.writeFile(workbook, filename);
}
