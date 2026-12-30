import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Monitor, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'settings' | 'menu';
  onAction?: () => void;
}

export function PWAInstallButton({ variant = 'settings', onAction }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, os, isIOS, isSafariMac, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const label = os === 'windows' ? 'Install for Windows' : 'Install for Mac';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAction?.();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'menu' ? (
        <button
          type="button"
          onClick={handleClick}
          className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left transition-all duration-150 hover:translate-x-[1px] hover:bg-sky-500 hover:text-white active:scale-[0.98]"
        >
          <span>{label}…</span>
          <Download className="h-3 w-3 opacity-80" />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="flex w-full items-center justify-between gap-3 rounded-[11px] bg-white/[0.08] px-3 py-2 text-left transition-all duration-200 hover:bg-white/[0.14] active:scale-[0.98]"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-sky-500/20 text-sky-400">
              <Monitor className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-white">{label}</p>
              <p className="text-[10.5px] text-white/48">
                {isInstallable
                  ? 'Add Nook as a standalone desktop app'
                  : 'Open install guide for Windows & Mac'}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-[7px] bg-white px-2.5 py-1 text-[10.5px] font-semibold text-black">
            {isInstallable ? 'Install' : 'Guide'}
          </span>
        </button>
      )}

      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="nook-backdrop-enter fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[3px]"
            onClick={() => setShowGuide(false)}
          >
            <div
              role="dialog"
              aria-label="Install Nook on Windows and Mac"
              onClick={(e) => e.stopPropagation()}
              className="nook-modal-enter w-full max-w-[340px] rounded-[18px] border border-white/15 bg-[#121318]/95 p-4 text-white shadow-[0_24px_64px_rgba(0,0,0,0.68)] backdrop-blur-2xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[14px] font-semibold tracking-tight">Install Nook Desktop</h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install guide"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white/70 hover:bg-white/18 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {isIOS ? (
                <div className="space-y-2 text-[12px] leading-relaxed text-white/75">
                  <p>1. Tap the <strong>Share</strong> button in Safari.</p>
                  <p>2. Tap <strong>Add to Home Screen</strong> to install Nook.</p>
                </div>
              ) : (
                <div className="space-y-2.5 text-[11.5px] leading-relaxed text-white/75">
                  <div
                    className={`rounded-[11px] border p-2.5 ${
                      os === 'mac' ? 'border-sky-400/40 bg-sky-500/10' : 'border-white/10 bg-white/[0.04]'
                    }`}
                  >
                    <p className="mb-1 text-[12px] font-semibold text-white">macOS</p>
                    <p>
                      {isSafariMac
                        ? 'In Safari, open File → Add to Dock to launch Nook as its own Mac app.'
                        : 'In Chrome or Edge, click the Install icon in the address bar (or File → Add to Dock in Safari).'}
                    </p>
                  </div>

                  <div
                    className={`rounded-[11px] border p-2.5 ${
                      os === 'windows' ? 'border-sky-400/40 bg-sky-500/10' : 'border-white/10 bg-white/[0.04]'
                    }`}
                  >
                    <p className="mb-1 text-[12px] font-semibold text-white">Windows</p>
                    <p>
                      In Edge or Chrome, click the Install app icon in the address bar, or open menu → Apps → Install Nook.
                    </p>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowGuide(false);
                  onAction?.();
                }}
                className="mt-3.5 w-full rounded-[10px] bg-white py-2 text-[12px] font-semibold text-black transition-all hover:opacity-90 active:scale-[0.98]"
              >
                Done
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
