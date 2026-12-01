export type JastipStatus = 
  | 'OPEN_PO'         // Buka Pre-Order
  | 'PURCHASED'       // Barang sudah dibeli di toko asal
  | 'SHIPPED_INTL'    // Pengiriman internasional dari negara asal
  | 'CUSTOMS'         // Sedang proses Bea Cukai
  | 'LOCAL_TRANSIT'   // Dalam pengiriman lokal ke alamat pemesan
  | 'COMPLETED'       // Transaksi selesai & diterima
  | 'CANCELLED';      // Dibatalkan

export type ProductCategory = 
  | 'Photocard & POB'
  | 'Boneka & Plushie'
  | 'Gantungan Kunci & Keychain'
  | 'Blind Box & Pop Mart'
  | 'Acrylic Standee & Pin'
  | 'Binder & Sleeve PC'
  | 'Hobby & Collectibles'
  | 'Lainnya';

export type OriginCountry = 
  | 'Jepang 🇯🇵'
  | 'Korea Selatan 🇰🇷'
  | 'Singapura 🇸🇬'
  | 'Thailand 🇹🇭'
  | 'Amerika Serikat 🇺🇸'
  | 'Eropa 🇪🇺'
  | 'Australia 🇦🇺';

export type PaymentStatus =
  | 'UNPAID'
  | 'WAITING_VERIFICATION'
  | 'PAID'
  | 'REFUNDED';

export type PaymentMethod = 'QRIS' | 'TRANSFER_BANK';

export interface JastipItem {
  id: string;
  orderCode: string;          // e.g. JTP-202609-001
  itemName: string;
  category: ProductCategory;
  country: OriginCountry;
  storeName: string;          // e.g. Donki Ginza, Olive Young Hongdae
  originalCurrency: 'JPY' | 'KRW' | 'SGD' | 'THB' | 'USD' | 'EUR' | 'AUD';
  originalPrice: number;      // e.g. 3500 JPY
  exchangeRate: number;       // e.g. 105 IDR/JPY
  priceInIdr: number;         // originalPrice * exchangeRate
  jastipFee: number;          // Fee jasa per item
  taxEstimate: number;        // Estimasi bea cukai / pajak
  totalPriceIdr: number;      // priceInIdr + jastipFee + taxEstimate
  quantity: number;
  weightGrams?: number;
  
  // Sensitive Data (Simulated Encrypted in PostgreSQL)
  customerName: string;
  customerEmail?: string;     // Binding to user account
  userId?: string;            // Binding to user account ID
  customerPhone: string;      // Masked or encrypted
  customerAddress: string;    // Masked or encrypted
  encryptedIdentityHash?: string; // AES-256 representation

  // Seller Ownership (Strict per-seller catalog isolation)
  sellerId?: string;
  sellerEmail?: string;
  sellerName?: string;
  isBuyerOrder?: boolean;
  sourceItemId?: string;

  // Payment Tracking
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentMethod;
  paymentMethodLabel?: string;
  paymentCode?: string;
  paymentProofNote?: string;
  paidAt?: string;

  status: JastipStatus;
  trackingNumber?: string;    // Resi pengiriman
  notes?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export type ThemeType = 'minimal-clean' | 'neo-traveler' | 'luxury-tokyo' | 'warm-market';

export interface UserAuth {
  id: string;
  username: string;
  fullName: string;
  role: 'admin_jastiper' | 'buyer';
  email: string;
  jwtToken: string;
  tokenExpiresAt: string;
  phoneNumber?: string;
  address?: string;
}
