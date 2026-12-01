import React from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { JastipItem } from '../types/jastip';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  item: JastipItem | null;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  item,
  onClose,
  onConfirm,
}) => {
  if (!isOpen || !item) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/55 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative glass-modal rounded-3xl max-w-md w-full p-6 text-center overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-rose-400/50 to-transparent pointer-events-none" />
        <div className="w-12 h-12 rounded-2xl bg-rose-500/12 backdrop-blur-md border border-rose-300/60 text-rose-600 flex items-center justify-center mx-auto mb-4 shadow-xs">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">
          Konfirmasi Hapus Pesanan
        </h3>
        <p className="text-xs text-slate-600 mt-2">
          Apakah Anda yakin ingin menghapus data titipan <strong className="text-slate-900 font-semibold">{item.itemName}</strong> ({item.orderCode}) untuk pemesan <strong className="text-slate-900">{item.customerName}</strong>?
        </p>
        <div className="mt-3 p-2.5 rounded-xl bg-white/55 backdrop-blur-md border border-white/75 text-[11px] text-slate-600">
          Data akan dihapus secara permanen dari basis data PostgreSQL.
        </div>

        <div className="mt-6 flex items-center justify-center space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white/60 hover:bg-white/90 border border-white/80 rounded-xl transition-colors cursor-pointer"
          >
            Batalkan
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors flex items-center space-x-1.5 shadow-md shadow-rose-600/20 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Ya, Hapus Data</span>
          </button>
        </div>
      </div>
    </div>
  );
};
