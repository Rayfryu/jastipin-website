import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Check } from 'lucide-react';

export interface FilterOption {
  value: string;
  label: string;
  dotClass?: string;
}

interface AnimatedFilterSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  icon?: React.ReactNode;
  ariaLabel?: string;
  className?: string;
  triggerClassName?: string;
  minMenuWidth?: number;
}

export const AnimatedFilterSelect: React.FC<AnimatedFilterSelectProps> = ({
  value,
  onChange,
  options,
  icon,
  ariaLabel,
  className = '',
  triggerClassName,
  minMenuWidth = 200,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
    openAbove: boolean;
  }>({ top: 0, left: 0, width: minMenuWidth, openAbove: false });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value) || options[0];
  const isFiltered = value !== 'ALL';

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const desiredWidth = Math.max(rect.width, minMenuWidth);
    const viewportWidth = window.innerWidth;
    const padding = 12;

    let left = rect.left;
    if (left + desiredWidth > viewportWidth - padding) {
      left = Math.max(padding, viewportWidth - desiredWidth - padding);
    }

    const estimatedHeight = Math.min(options.length * 38 + 16, 290);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openAbove = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
    const top = openAbove
      ? rect.top - estimatedHeight - 6
      : rect.bottom + 6;

    setMenuPos({
      top,
      left,
      width: desiredWidth,
      openAbove,
    });
  }, [minMenuWidth, options.length]);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleScrollOrResize = () => updatePosition();
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, updatePosition]);

  const originOffsetY = menuPos.openAbove ? 8 : -8;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => {
          if (!isOpen) updatePosition();
          setIsOpen((prev) => !prev);
        }}
        className={`group inline-flex items-center justify-between gap-2 px-3 py-2 text-xs rounded-xl font-bold transition-all duration-200 cursor-pointer active:scale-[0.97] select-none ${
          triggerClassName
            ? triggerClassName
            : isOpen
              ? 'bg-white/95 border border-indigo-400 ring-2 ring-indigo-500/20 text-slate-900 shadow-sm'
              : isFiltered
                ? 'bg-indigo-50/90 hover:bg-indigo-50 border border-indigo-300/90 text-indigo-950 shadow-2xs'
                : 'glass-input hover:bg-white/85 text-slate-800'
        } ${className}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {selectedOption?.dotClass && (
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${selectedOption.dotClass}`}
            />
          )}
          {icon && (
            <span
              className={`shrink-0 transition-transform duration-200 ${
                isOpen ? 'scale-110 text-indigo-600' : isFiltered ? 'text-indigo-600' : 'text-slate-500 group-hover:text-slate-700'
              }`}
            >
              {icon}
            </span>
          )}
          <span className="truncate">{selectedOption?.label}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-250 ease-out ${
            isOpen
              ? 'rotate-180 opacity-90'
              : 'opacity-70 group-hover:opacity-100'
          }`}
        />
      </button>

      {createPortal(
        <AnimatePresence>
          {isOpen && (
            <motion.div
              ref={menuRef}
              role="listbox"
              aria-label={ariaLabel}
              initial={{ opacity: 0, y: originOffsetY, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: originOffsetY, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 480, damping: 32, mass: 0.75 }}
              style={{
                position: 'fixed',
                top: menuPos.top,
                left: menuPos.left,
                width: menuPos.width,
                zIndex: 90,
                transformOrigin: menuPos.openAbove ? 'bottom center' : 'top center',
              }}
              className="rounded-2xl p-1.5 bg-white/92 backdrop-blur-2xl backdrop-saturate-180 border border-white/95 shadow-[0_22px_54px_-12px_rgba(15,23,42,0.24),0_0_0_1px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,1)] max-h-72 overflow-y-auto"
            >
              <div className="space-y-0.5">
                {options.map((opt, idx) => {
                  const active = opt.value === value;
                  return (
                    <motion.button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={active}
                      initial={{ opacity: 0, x: -4 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.16,
                        delay: Math.min(idx * 0.018, 0.12),
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      onClick={() => {
                        onChange(opt.value);
                        setIsOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-all duration-150 cursor-pointer active:scale-[0.98] ${
                        active
                          ? 'bg-slate-950 text-white shadow-xs'
                          : 'text-slate-700 hover:bg-indigo-500/10 hover:text-indigo-950 hover:pl-3.5'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {opt.dotClass && (
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${opt.dotClass}`}
                          />
                        )}
                        <span className="truncate">{opt.label}</span>
                      </span>
                      {active && (
                        <motion.span
                          initial={{ scale: 0.4, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                          className="shrink-0"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        </motion.span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};
