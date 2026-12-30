import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Download, Laptop, Monitor, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ResolvedPlatform } from '../utils/platform';

export const APP_RELEASE_VERSION = 'v1.0';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function downloadDesktopShortcut(target: ResolvedPlatform) {
  const safeUrl = `${window.location.origin}${window.location.pathname}`;
  let content: string;
  let filename: string;
  let mimeType: string;

  if (target === 'mac') {
    filename = `Nook-${APP_RELEASE_VERSION}-macOS.webloc`;
    mimeType = 'application/xml;charset=utf-8';
    content = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>URL</key>
  <string>${escapeXml(safeUrl)}</string>
</dict>
</plist>
`;
  } else {
    filename = `Nook-${APP_RELEASE_VERSION}-Windows.url`;
    mimeType = 'application/x-mswinurl;charset=utf-8';
    content = `[InternetShortcut]\r\nURL=${safeUrl}\r\n`;
  }

  const blob = new Blob([content], { type: mimeType });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

interface DownloadButtonsProps {
  onAction?: () => void;
}

export function DownloadMenuButtons({ onAction }: DownloadButtonsProps) {
  const { isInstallable, isInstalled, isSafariMac, install } = usePWAInstall();
  const [dialogTarget, setDialogTarget] = useState<ResolvedPlatform | null>(null);
  const [downloadedTarget, setDownloadedTarget] = useState<ResolvedPlatform | null>(null);

  const openFor = (target: ResolvedPlatform) => {
    setDownloadedTarget(null);
    setDialogTarget(target);
  };

  const handleInstallApp = async () => {
    const ok = await install();
    if (ok) {
      setDialogTarget(null);
      onAction?.();
    }
  };

  const handleDownloadShortcut = (target: ResolvedPlatform) => {
    downloadDesktopShortcut(target);
    setDownloadedTarget(target);
  };

  const itemClass =
    'flex w-full items-center justify-between gap-2 rounded-[6px] px-2.5 py-1.5 text-left transition-all duration-150 hover:translate-x-[1px] hover:bg-sky-500 hover:text-white active:scale-[0.98]';

  return (
    <>
      <button type="button" onClick={() => openFor('mac')} className={itemClass}>
        <span className="flex items-center gap-1.5">
          <Laptop className="h-3 w-3 opacity-85" />
          <span>Download for Mac</span>
        </span>
        <span className="font-mono text-[9.5px] opacity-60">{APP_RELEASE_VERSION}</span>
      </button>

      <button type="button" onClick={() => openFor('windows')} className={itemClass}>
        <span className="flex items-center gap-1.5">
          <Monitor className="h-3 w-3 opacity-85" />
          <span>Download for Windows</span>
        </span>
        <span className="font-mono text-[9.5px] opacity-60">{APP_RELEASE_VERSION}</span>
      </button>

      {dialogTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-nook-download-dialog="true"
            className="nook-backdrop-enter fixed inset-0 z-[70] flex items-center justify-center bg-black/48 p-4 backdrop-blur-[3px]"
            onClick={() => setDialogTarget(null)}
          >
            <div
              role="dialog"
              aria-label={`Download Nook for ${dialogTarget === 'mac' ? 'Mac' : 'Windows'}`}
              onClick={(e) => e.stopPropagation()}
              className={`nook-modal-enter w-full max-w-[350px] border border-white/15 bg-[#121318]/95 p-4 text-white shadow-[0_24px_64px_rgba(0,0,0,0.68)] backdrop-blur-2xl ${
                dialogTarget === 'windows' ? 'rounded-[12px]' : 'rounded-[18px]'
              }`}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-sky-500/20 text-sky-400">
                    {dialogTarget === 'mac' ? (
                      <Laptop className="h-4 w-4" />
                    ) : (
                      <Monitor className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-[14px] font-semibold tracking-tight">
                        {dialogTarget === 'mac' ? 'Nook for Mac' : 'Nook for Windows'}
                      </h3>
                      <span className="rounded bg-white/12 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-white/80">
                        {APP_RELEASE_VERSION}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-white/48">
                      {dialogTarget === 'mac' ? 'macOS launcher & web app' : 'Windows launcher & web app'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDialogTarget(null)}
                  aria-label="Close download dialog"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white/70 hover:bg-white/18 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-2">
                {isInstallable && !isInstalled && (
                  <button
                    type="button"
                    onClick={handleInstallApp}
                    className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-sky-500 py-2 text-[12px] font-semibold text-white transition-all hover:bg-sky-400 active:scale-[0.98]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Install Standalone App</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleDownloadShortcut(dialogTarget)}
                  className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-white py-2 text-[12px] font-semibold text-black transition-all hover:opacity-90 active:scale-[0.98]"
                >
                  {downloadedTarget === dialogTarget ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>
                        {dialogTarget === 'mac'
                          ? 'Downloaded .webloc Launcher'
                          : 'Downloaded .url Launcher'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" />
                      <span>
                        {dialogTarget === 'mac'
                          ? `Download for Mac (${APP_RELEASE_VERSION})`
                          : `Download for Windows (${APP_RELEASE_VERSION})`}
                      </span>
                    </>
                  )}
                </button>
              </div>

              <div className="mt-3 rounded-[10px] border border-white/10 bg-white/[0.04] p-2.5 text-[11px] leading-relaxed text-white/70">
                {dialogTarget === 'mac' ? (
                  <p>
                    {isSafariMac
                      ? 'For a dedicated app window on macOS, open Safari menu File → Add to Dock. You can also drag the .webloc shortcut onto your Desktop.'
                      : 'In Chrome or Edge on macOS, click the Install icon in the address bar — or open Safari → File → Add to Dock.'}
                  </p>
                ) : (
                  <p>
                    In Microsoft Edge or Chrome on Windows, click the Install app icon in the address bar (or Menu → Apps → Install Nook). The .url shortcut opens Nook from your Desktop.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setDialogTarget(null);
                  onAction?.();
                }}
                className="mt-3 w-full rounded-[9px] bg-white/[0.08] py-1.5 text-[11.5px] font-medium text-white/80 transition-colors hover:bg-white/[0.14] hover:text-white"
              >
                Close
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
