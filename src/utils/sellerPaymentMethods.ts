export interface SellerBankAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface SellerQrisConfig {
  merchantName: string;
  nmid: string;
  qrisImageUrl?: string;
}

export interface SellerPaymentConfig {
  sellerKey: string;
  qris: SellerQrisConfig;
  banks: SellerBankAccount[];
}

const STORAGE_KEY = 'jastipgo_seller_payment_configs_v1';

export const buildSellerKey = (sellerId?: string, sellerEmail?: string): string => {
  if (sellerId && sellerId.trim()) return sellerId.trim();
  if (sellerEmail && sellerEmail.trim()) return sellerEmail.trim().toLowerCase();
  return 'default-seller';
};

const createDefaultConfig = (
  sellerKey: string,
  sellerName?: string
): SellerPaymentConfig => {
  const cleanName = (sellerName || 'JastipIn Official').trim();
  const suffix = sellerKey.replace(/[^a-z0-9]/gi, '').slice(-6).toUpperCase() || '001';
  return {
    sellerKey,
    qris: {
      merchantName: `QRIS ${cleanName}`,
      nmid: `ID102026${suffix}88`,
      qrisImageUrl: '',
    },
    banks: [],
  };
};

const readAllConfigs = (): Record<string, SellerPaymentConfig> => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed as Record<string, SellerPaymentConfig>;
      }
    }
  } catch (e) {
    console.error(e);
  }
  return {};
};

const writeAllConfigs = (configs: Record<string, SellerPaymentConfig>) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(configs));
  } catch (e) {
    console.error(e);
  }
};

export const getSellerPaymentConfig = (
  sellerId?: string,
  sellerEmail?: string,
  sellerName?: string
): SellerPaymentConfig => {
  const key = buildSellerKey(sellerId, sellerEmail);
  const all = readAllConfigs();
  const existing = all[key];
  if (!existing) {
    return createDefaultConfig(key, sellerName);
  }
  return {
    sellerKey: key,
    qris: {
      merchantName: existing.qris?.merchantName || `QRIS ${sellerName || 'JastipIn Official'}`,
      nmid: existing.qris?.nmid || `ID10202600188`,
      qrisImageUrl: existing.qris?.qrisImageUrl || '',
    },
    banks: Array.isArray(existing.banks) ? existing.banks : [],
  };
};

export const saveSellerPaymentConfig = (
  config: SellerPaymentConfig
): SellerPaymentConfig => {
  const all = readAllConfigs();
  const normalized: SellerPaymentConfig = {
    sellerKey: config.sellerKey,
    qris: {
      merchantName: config.qris.merchantName.trim() || 'QRIS JastipIn',
      nmid: config.qris.nmid.trim() || 'ID10202600188',
      qrisImageUrl: config.qris.qrisImageUrl?.trim() || '',
    },
    banks: config.banks,
  };
  all[config.sellerKey] = normalized;
  writeAllConfigs(all);
  return normalized;
};
