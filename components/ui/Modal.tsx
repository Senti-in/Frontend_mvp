"use client";
import React, { useEffect, useState } from "react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /**
   * When true the modal stays centered on mobile screens instead of sliding up from bottom.
   * Default: false
   */
  centerOnMobile?: boolean;
}

export default function Modal({ isOpen, onClose, children, centerOnMobile = false }: ModalProps) {
  const [closing, setClosing] = useState(false);

  // handle close animation
  const handleClose = () => {
    setClosing(true);
    // match animation durations below (250/300ms)
    setTimeout(() => {
      setClosing(false);
      onClose();
    }, 300);
  };

  // lock background scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev || "";
    };
  }, [isOpen]);

  if (!isOpen && !closing) return null;

  // outer container alignment:
  // - default: mobile items-end (slide up), md: items-center
  // - centerOnMobile: items-center always
  const outerAlignmentClass = centerOnMobile ? "items-center" : "items-end sm:items-center";

  // modal shape on mobile: if centered use rounded-2xl, else rounded-t-2xl (sheet-like)
  const mobileRoundingClass = centerOnMobile ? "rounded-2xl max-md:mx-5" : "rounded-t-2xl sm:rounded-2xl";

  // entry/exit animation classes:
  // - if centered: scale + fade
  // - if not centered: slide from bottom + fade
  const contentAnimationClass = centerOnMobile
    ? closing
      ? "opacity-0 scale-95"
      : "opacity-100 scale-100"
    : closing
    ? "translate-y-full sm:translate-y-0 opacity-0"
    : "translate-y-0 sm:translate-y-0 opacity-100";

  return (
    <div
      className={`fixed inset-0 z-50 flex ${outerAlignmentClass} justify-center`}
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/30 backdrop-blur-sm transition-opacity duration-200 ${closing ? "opacity-0" : "opacity-100"}`}
        onClick={handleClose}
      />

      {/* Modal Content */}
      <div
        className={`
          relative bg-[#0f0f0f] border border-[#333333] shadow-2xl
          w-full px-6 py-4 max-h-[90vh] overflow-y-auto

          sm:max-w-md sm:w-full sm:h-auto sm:px-8 sm:py-6 flex items-center justify-center

          ${mobileRoundingClass}
          ${contentAnimationClass}

          transform transition-all duration-300 ease-out
        `}
        onClick={(e) => e.stopPropagation()}
        style={{
          // when not centered on mobile we want the modal aligned to bottom visually,
          // so keep it constrained in height and let rounded top show. When centered, allow regular height.
          // No inline JS animation required — CSS classes handle it.
        }}
      >
        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 w-8 h-8 bg-[#333333] rounded-full flex items-center justify-center hover:bg-[#404040] transition-colors"
          aria-label="Close modal"
        >
          <svg
            className="w-3.5 h-3.5 text-white"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>

        {children}
      </div>

      <style jsx>{`
        /* ensure the mobile sheet (not centered) appears glued to bottom visually */
        @media (max-width: 767px) {
          .${mobileRoundingClass} {
            /* no-op — rounding applied via className */
          }
        }

        /* tweak transition timing slightly for scale vs translate */
        .scale-95 { transform: scale(0.95); }
        .scale-100 { transform: scale(1); }
        .translate-y-full { transform: translateY(100%); }
        .translate-y-0 { transform: translateY(0); }
        .opacity-0 { opacity: 0; }
        .opacity-100 { opacity: 1; }
      `}</style>
    </div>
  );
}
