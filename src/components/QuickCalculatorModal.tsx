import React, { useState } from 'react';
import { X, Calculator, ArrowRight, RefreshCw, CheckCircle } from 'lucide-react';
import { INITIAL_CURRENCY_RATES } from '../data/mockData';
import { formatIDR } from '../utils/security';

interface QuickCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyToNew: (calculated: {
    currency: 'JPY' | 'KRW' | 'SGD' | 'THB' | 'USD' | 'EUR' | 'AUD';
    originalPrice: number;
    exchangeRate: number;
    fee: number;
    tax: number;
  }) => void;
}

export const QuickCalculatorModal: React.FC<QuickCalculatorModalProps> = ({
  isOpen,
  onClose,
  onApplyToNew,
}) => {
  const [currency, setCurrency] = useState<'JPY' | 'KRW' | 'SGD' | 'THB' | 'USD' | 'EUR' | 'AUD'>('JPY');
  const [foreignPrice, setForeignPrice] = useState<number>(3000);
  const [customRate, setCustomRate] = useState<number>(INITIAL_CURRENCY_RATES.JPY);
  const [feeType, setFeeType] = useState<'flat' | 'percentage'>('flat');
  const [feeValue, setFeeValue] = useState<number>(65000);
  const [includeTax, setIncludeTax] = useState<boolean>(false);
  const [taxPercent, setTaxPercent] = useState<number>(7.5);

  if (!isOpen) return null;

  const handleCurrencySelect = (c: 'JPY' | 'KRW' | 'SGD' | 'THB' | 'USD' | 'EUR' | 'AUD') => {
    setCurrency(c);
    setCustomRate(INITIAL_CURRENCY_RATES[c]);
  };

  const rawIdr = Math.round(foreignPrice * customRate);
  const calculatedFee = feeType === 'flat' ? feeValue : Math.round((rawIdr * feeValue) / 100);
  const calculatedTax = includeTax ? Math.round((rawIdr * taxPercent) / 100) : 0;
  const grandTotal = rawIdr + calculatedFee + calculatedTax;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative overflow-hidden glass-modal rounded-3xl max-w-lg w-full p-6">
        {/* Specular Top Edge Light Refraction */}
        <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-indigo-500/35 to-transparent pointer-events-none" />

        <div className="flex items-center justify-between pb-3.5 border-b border-white/60">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl glass-hint-indigo text-indigo-600 flex items-center justify-center shadow-xs">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-sm sm:text-base">Kalkulator Kurs & Fee</h3>
              <p className="text-[11px] text-slate-600">Hitung cepat konversi mata uang & estimasi total</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-500 hover:text-slate-800 rounded-xl bg-white/50 hover:bg-white/80 border border-white/75 transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          {/* Currency selection */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Pilih Mata Uang Negara Tujuan</label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['JPY', 'KRW', 'SGD', 'THB', 'USD', 'EUR', 'AUD'] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => handleCurrencySelect(curr)}
                  className={`py-1.5 px-2 rounded-lg font-bold text-xs border transition-all cursor-pointer ${
                    currency === curr 
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' 
                      : 'bg-white/60 text-slate-700 border-white/80 hover:bg-white/90'
                  }`}
                >
                  {curr}
                </button>
              ))}
            </div>
          </div>

          {/* Price & Exchange Rate */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Harga Barang ({currency})
              </label>
              <input
                type="number"
                value={foreignPrice || ''}
                onChange={(e) => setForeignPrice(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 glass-input rounded-xl font-mono tabular-nums font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-700">Kurs Konversi (IDR)</label>
                <button
                  type="button"
                  onClick={() => setCustomRate(INITIAL_CURRENCY_RATES[currency])}
                  className="text-[10px] text-indigo-600 hover:underline flex items-center space-x-0.5 cursor-pointer"
                  title="Reset ke kurs acuan pasar"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  <span>Reset</span>
                </button>
              </div>
              <input
                type="number"
                step="any"
                value={customRate || ''}
                onChange={(e) => setCustomRate(parseFloat(e.target.value) || 1)}
                className="w-full px-3 py-2 glass-input rounded-xl font-mono tabular-nums text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Jastip Fee */}
          <div className="p-3 bg-white/50 backdrop-blur-md rounded-xl border border-white/75 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">Keuntungan Fee Jastip</span>
              <div className="flex bg-slate-200/65 p-0.5 rounded-lg text-[10px] border border-white/70">
                <button
                  type="button"
                  onClick={() => { setFeeType('flat'); setFeeValue(65000); }}
                  className={`px-2 py-0.5 rounded-md font-bold cursor-pointer ${feeType === 'flat' ? 'bg-white/95 shadow-xs text-slate-900' : 'text-slate-600'}`}
                >
                  Nominal Flat (Rp)
                </button>
                <button
                  type="button"
                  onClick={() => { setFeeType('percentage'); setFeeValue(15); }}
                  className={`px-2 py-0.5 rounded-md font-bold cursor-pointer ${feeType === 'percentage' ? 'bg-white/95 shadow-xs text-slate-900' : 'text-slate-600'}`}
                >
                  Persentase (%)
                </button>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="number"
                value={feeValue || ''}
                onChange={(e) => setFeeValue(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-1.5 glass-input rounded-lg font-mono tabular-nums font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
              />
              <span className="text-slate-600 font-semibold">{feeType === 'flat' ? 'IDR' : '%'}</span>
            </div>
          </div>

          {/* Tax Checkbox */}
          <div className="flex items-center justify-between">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeTax}
                onChange={(e) => setIncludeTax(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-0"
              />
              <span className="text-slate-700 font-medium">Hitung Estimasi Bea Cukai / Pajak Impor</span>
            </label>
            {includeTax && (
              <span className="text-[11px] text-slate-600 font-mono tabular-nums">
                {taxPercent}% &times; barang = {formatIDR(calculatedTax)}
              </span>
            )}
          </div>

          {/* Result Card */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-950/95 to-slate-950/95 backdrop-blur-xl border border-white/15 text-white space-y-2 shadow-lg">
            <div className="flex justify-between items-center text-indigo-200 text-[11px]">
              <span>Harga Konversi ({currency} to IDR):</span>
              <span className="font-mono tabular-nums">{formatIDR(rawIdr)}</span>
            </div>
            <div className="flex justify-between items-center text-emerald-300 text-[11px]">
              <span>Fee Jastiper (Untung):</span>
              <span className="font-mono tabular-nums">+{formatIDR(calculatedFee)}</span>
            </div>
            {includeTax && (
              <div className="flex justify-between items-center text-rose-300 text-[11px]">
                <span>Pajak Bea Cukai:</span>
                <span className="font-mono tabular-nums">+{formatIDR(calculatedTax)}</span>
              </div>
            )}
            <div className="pt-2 border-t border-indigo-700/60 flex justify-between items-baseline">
              <span className="font-bold text-xs uppercase tracking-wider text-indigo-100">Harga Jual ke Pembeli:</span>
              <span className="text-xl font-black font-mono tabular-nums text-emerald-400">{formatIDR(grandTotal)}</span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end space-x-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white/55 hover:bg-white/85 border border-white/75 rounded-xl transition-colors cursor-pointer"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => {
              onApplyToNew({
                currency,
                originalPrice: foreignPrice,
                exchangeRate: customRate,
                fee: calculatedFee,
                tax: calculatedTax,
              });
              onClose();
            }}
            className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl flex items-center space-x-1.5 shadow-sm cursor-pointer"
          >
            <span>Terapkan ke Pesanan Baru</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
