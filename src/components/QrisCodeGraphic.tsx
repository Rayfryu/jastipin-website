import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';

interface QrisCodeGraphicProps {
  merchantName: string;
  nmid: string;
  amount?: number;
  invoiceCode?: string;
  customImageUrl?: string;
  className?: string;
  alt?: string;
  onQrDataUrlReady?: (dataUrl: string) => void;
}

const tlv = (tag: string, value: string): string => {
  const len = value.length.toString().padStart(2, '0');
  return `${tag}${len}${value}`;
};

// Standard CRC-16/CCITT-FALSE checksum required by EMVCo / QRIS spec (Tag 63)
const crc16Ccitt = (input: string): string => {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i += 1) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
};

export const buildQrisPayload = ({
  merchantName,
  nmid,
  amount,
  invoiceCode,
}: {
  merchantName: string;
  nmid: string;
  amount?: number;
  invoiceCode?: string;
}): string => {
  const cleanMerchant = (merchantName || 'JastipIn Official').slice(0, 25);
  const cleanNmid = (nmid || 'ID10202600188').slice(0, 25);
  const cleanInvoice = (invoiceCode || 'JASTIPIN').replace(/[^A-Z0-9-]/gi, '').slice(0, 20);

  const merchantAccountInfo =
    tlv('00', 'ID.CO.QRIS.WWW') +
    tlv('01', cleanNmid) +
    tlv('02', cleanNmid) +
    tlv('03', 'UMI');

  const additionalData = tlv('01', cleanInvoice) + tlv('05', cleanNmid);

  const amountStr =
    typeof amount === 'number' && amount > 0
      ? Math.round(amount).toString()
      : '';

  const body =
    tlv('00', '01') +
    tlv('01', amountStr ? '12' : '11') +
    tlv('26', merchantAccountInfo) +
    tlv('51', tlv('00', 'ID.CO.QRIS.WWW') + tlv('02', cleanNmid) + tlv('03', 'UMI')) +
    tlv('52', '5999') +
    tlv('53', '360') +
    (amountStr ? tlv('54', amountStr) : '') +
    tlv('58', 'ID') +
    tlv('59', cleanMerchant) +
    tlv('60', 'JAKARTA') +
    tlv('61', '10110') +
    tlv('62', additionalData) +
    '6304';

  return `${body}${crc16Ccitt(body)}`;
};

export const QrisCodeGraphic: React.FC<QrisCodeGraphicProps> = ({
  merchantName,
  nmid,
  amount,
  invoiceCode,
  customImageUrl,
  className = 'w-full h-full object-contain',
  alt = 'Kode QRIS Pembayaran',
  onQrDataUrlReady,
}) => {
  const [generatedUrl, setGeneratedUrl] = useState<string>('');
  const [customFailed, setCustomFailed] = useState(false);

  const payload = useMemo(
    () => buildQrisPayload({ merchantName, nmid, amount, invoiceCode }),
    [merchantName, nmid, amount, invoiceCode]
  );

  useEffect(() => {
    setCustomFailed(false);
  }, [customImageUrl]);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(payload, {
      width: 560,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) {
          setGeneratedUrl(url);
          if (onQrDataUrlReady && !(customImageUrl && !customFailed)) {
            onQrDataUrlReady(url);
          }
        }
      })
      .catch((err) => {
        console.error('QR generation failed:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [payload, customImageUrl, customFailed, onQrDataUrlReady]);

  const activeSrc =
    customImageUrl && !customFailed ? customImageUrl : generatedUrl;

  if (!activeSrc) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-100 rounded-lg animate-pulse" />
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onLoad={() => {
        if (onQrDataUrlReady && activeSrc) {
          onQrDataUrlReady(activeSrc);
        }
      }}
      onError={() => {
        if (customImageUrl && !customFailed) {
          setCustomFailed(true);
        }
      }}
      className={className}
    />
  );
};
