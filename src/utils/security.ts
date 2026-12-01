export function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function maskPhoneNumber(phone: string): string {
  if (!phone) return '-';
  // Mask middle numbers: e.g. 0812-8877-3321 -> 0812-****-3321
  return phone.replace(/(\d{4})[- ]?(\d{3,4})[- ]?(\d+)/, '$1-****-$3');
}

export function maskAddress(address: string): string {
  if (!address) return '-';
  if (address.length <= 15) return address;
  const parts = address.split(',');
  if (parts.length > 1) {
    return `[Protected] ..., ${parts.slice(1).join(',').trim()}`;
  }
  return address.substring(0, 8) + '...' + address.substring(address.length - 8);
}

// JWT Token Generator & Inspector
export interface DecodedJWT {
  header: {
    alg: string;
    typ: string;
  };
  payload: {
    sub: string;
    email: string;
    name: string;
    role: string;
    iat: number;
    exp: number;
    iss: string;
  };
  signature: string;
}

export function generateMockJWT(userId: string, email: string, name: string, role: string): string {
  const header = {
    alg: 'HS256',
    typ: 'JWT',
  };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub: userId,
    email,
    name,
    role,
    iat: now,
    exp: now + 86400, // 24 hours
    iss: 'jastipgo-golang-api',
  };

  const toBase64Url = (obj: object) => {
    const jsonStr = JSON.stringify(obj);
    return btoa(unescape(encodeURIComponent(jsonStr)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  };

  const encodedHeader = toBase64Url(header);
  const encodedPayload = toBase64Url(payload);
  const fakeSignature = 'b9a8f278c10de53164927f8aef' + Math.random().toString(36).substring(2, 10);

  return `${encodedHeader}.${encodedPayload}.${fakeSignature}`;
}

export function decodeJWT(token: string): DecodedJWT | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const fromBase64Url = (str: string) => {
      let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
      while (base64.length % 4) {
        base64 += '=';
      }
      return decodeURIComponent(escape(atob(base64)));
    };

    const header = JSON.parse(fromBase64Url(parts[0]));
    const payload = JSON.parse(fromBase64Url(parts[1]));
    const signature = parts[2];

    return { header, payload, signature };
  } catch {
    return null;
  }
}

export function formatNameFromEmail(email: string): string {
  if (!email) return 'Pengguna';
  const localPart = email.split('@')[0] || 'Pengguna';
  const cleanParts = localPart
    .replace(/[0-9]+$/g, '')
    .split(/[._\-+]+/)
    .filter(Boolean);

  if (cleanParts.length === 0) {
    return localPart.charAt(0).toUpperCase() + localPart.slice(1);
  }

  return cleanParts
    .map(p => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join(' ');
}
