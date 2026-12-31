import { useRef, useState, FormEvent, DragEvent } from 'react';
import {
  ArrowDownToLine,
  Check,
  ChevronDown,
  FileText,
  Folder,
  Mail,
  MessageSquare,
  Plus,
  Radio,
  Send,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { DEFAULT_SHARE_APPS } from '../../data/presets';
import { ShelfFile } from '../../types';

interface ShelfPanelProps {
  files: ShelfFile[];
  isDraggingOver: boolean;
  shareApp: string;
  customShareApps: string[];
  onAddFiles: (list: FileList | null) => void;
  onRemoveFile: (id: string) => void;
  onClearAll: () => void;
  onChangeShareApp: (app: string) => void;
  onAddCustomShareApp: (app: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function ShareAppIcon({ name }: { name: string }) {
  const lower = name.toLowerCase();
  if (lower.includes('airdrop') || lower.includes('nearby') || lower.includes('quick share')) {
    return <Radio className="h-3 w-3 text-sky-400" />;
  }
  if (lower.includes('blip') || lower.includes('localsend')) {
    return <Zap className="h-3 w-3 text-amber-400" />;
  }
  if (lower.includes('mail')) {
    return <Mail className="h-3 w-3 text-indigo-300" />;
  }
  if (lower.includes('message')) {
    return <MessageSquare className="h-3 w-3 text-emerald-400" />;
  }
  return <Send className="h-3 w-3 text-white/75" />;
}

export function ShelfPanel({
  files,
  isDraggingOver,
  shareApp,
  customShareApps,
  onAddFiles,
  onRemoveFile,
  onClearAll,
  onChangeShareApp,
  onAddCustomShareApp,
}: ShelfPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [addingApp, setAddingApp] = useState(false);
  const [newAppName, setNewAppName] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const allApps = [...DEFAULT_SHARE_APPS, ...(customShareApps ?? [])];

  const handleShare = async () => {
    if (files.length === 0) {
      fileInputRef.current?.click();
      return;
    }

    const rawFiles = files.flatMap((f) => f.rawFiles ?? []);
    const summaryText = files
      .map((f) => (f.isFolder ? `${f.name}/ (${f.itemCount ?? 0} items)` : f.name))
      .join(', ');

    try {
      if (
        navigator.share &&
        rawFiles.length > 0 &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: rawFiles })
      ) {
        await navigator.share({
          files: rawFiles,
          title: `Shared via ${shareApp}`,
          text: summaryText,
        });
        setStatusMsg(`Shared via ${shareApp}`);
      } else if (shareApp.toLowerCase() === 'mail') {
        const subject = encodeURIComponent(`Files from Nook (${files.length})`);
        const body = encodeURIComponent(`Sharing:\n${summaryText}`);
        window.location.href = `mailto:?subject=${subject}&body=${body}`;
        setStatusMsg(`Opened in Mail`);
      } else if (navigator.share) {
        await navigator.share({
          title: `Shared via ${shareApp}`,
          text: summaryText,
        });
        setStatusMsg(`Shared via ${shareApp}`);
      } else {
        try {
          await navigator.clipboard?.writeText(summaryText);
        } catch {}
        setStatusMsg(`Sent via ${shareApp}`);
      }
    } catch {
      // User dismissed share sheet — stay quiet
      return;
    }

    window.setTimeout(() => setStatusMsg(null), 2400);
  };

  const handleAddAppSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newAppName.trim();
    if (!trimmed) return;
    if (!allApps.some((a) => a.toLowerCase() === trimmed.toLowerCase())) {
      onAddCustomShareApp(trimmed);
    } else {
      onChangeShareApp(trimmed);
    }
    setNewAppName('');
    setAddingApp(false);
    setPickerOpen(false);
  };

  const handleItemDragStart = (e: DragEvent<HTMLDivElement>, file: ShelfFile) => {
    setDraggingId(file.id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('application/x-nook-shelf-id', file.id);
    e.dataTransfer.setData('text/plain', file.name);
    if (!file.isFolder && file.url) {
      const mime = file.type || 'application/octet-stream';
      e.dataTransfer.setData('DownloadURL', `${mime}:${file.name}:${file.url}`);
    }
  };

  const handleItemDragEnd = (e: DragEvent<HTMLDivElement>, file: ShelfFile) => {
    setDraggingId(null);
    // If moved to an external OS/browser target outside our desktop handler, remove from shelf
    if (e.dataTransfer.dropEffect === 'move' || e.dataTransfer.dropEffect === 'copy') {
      onRemoveFile(file.id);
    }
  };

  return (
    <div className="nook-content-enter flex h-full flex-col justify-between gap-2 px-0.5">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={(e) => {
          onAddFiles(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Top area: File & Folder Tray or App Switcher */}
      {pickerOpen ? (
        <div className="nook-menu-enter flex flex-1 flex-col justify-between rounded-[11px] bg-white/[0.05] p-2">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[10.5px] font-medium text-white/60">Choose sharing app</span>
            <button
              type="button"
              onClick={() => {
                setPickerOpen(false);
                setAddingApp(false);
              }}
              className="rounded-full p-0.5 text-white/45 hover:bg-white/10 hover:text-white"
              aria-label="Close app picker"
            >
              <X className="h-3 w-3" />
            </button>
          </div>

          <div className="notch-scroll flex flex-wrap gap-1 overflow-y-auto">
            {allApps.map((app) => {
              const active = app === shareApp;
              return (
                <button
                  key={app}
                  type="button"
                  onClick={() => {
                    onChangeShareApp(app);
                    setPickerOpen(false);
                  }}
                  className={`flex items-center gap-1 rounded-[7px] px-2 py-1 text-[10.5px] font-medium transition-colors ${
                    active
                      ? 'bg-white text-black'
                      : 'bg-white/[0.08] text-white/80 hover:bg-white/[0.15] hover:text-white'
                  }`}
                >
                  {active ? <Check className="h-2.5 w-2.5" /> : <ShareAppIcon name={app} />}
                  <span>{app}</span>
                </button>
              );
            })}

            {!addingApp ? (
              <button
                type="button"
                onClick={() => setAddingApp(true)}
                className="flex items-center gap-1 rounded-[7px] border border-dashed border-white/25 px-2 py-1 text-[10.5px] font-medium text-white/60 hover:border-white/45 hover:text-white"
              >
                <Plus className="h-2.5 w-2.5" />
                <span>Custom</span>
              </button>
            ) : (
              <form onSubmit={handleAddAppSubmit} className="flex w-full items-center gap-1.5 pt-1">
                <input
                  type="text"
                  value={newAppName}
                  onChange={(e) => setNewAppName(e.target.value)}
                  placeholder="App name (e.g. Taildrop)"
                  autoFocus
                  className="min-w-0 flex-1 rounded-[7px] bg-white/[0.1] px-2 py-1 text-[10.5px] text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-white/35"
                />
                <button
                  type="submit"
                  className="rounded-[7px] bg-white px-2.5 py-1 text-[10px] font-semibold text-black hover:opacity-90"
                >
                  Use
                </button>
              </form>
            )}
          </div>
        </div>
      ) : files.length === 0 || isDraggingOver ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter') fileInputRef.current?.click();
          }}
          className={`flex flex-1 w-full cursor-pointer flex-col items-center justify-center rounded-[11px] border border-dashed transition-colors ${
            isDraggingOver
              ? 'border-sky-400 bg-sky-400/12 text-sky-200'
              : 'border-white/20 bg-white/[0.04] text-white/55 hover:border-white/35 hover:text-white/80'
          }`}
        >
          <p className="text-[11px] font-medium">
            {isDraggingOver ? 'Release to stash file or folder' : 'Drop files or folders here'}
          </p>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[10.5px] font-medium text-white/50">
              Shelf · <span className="font-mono tabular-nums">{files.length}</span>
              <span className="ml-1.5 text-[9.5px] text-white/35">Drag out to desktop</span>
            </span>
            <button
              type="button"
              onClick={onClearAll}
              aria-label="Clear shelf"
              className="flex items-center rounded-full p-1 text-white/45 hover:bg-white/10 hover:text-rose-400"
            >
              <Trash2 className="h-2.5 w-2.5" />
            </button>
          </div>

          <div className="notch-scroll flex flex-1 gap-1.5 overflow-x-auto pb-0.5">
            {files.map((file) => {
              const isImg = !file.isFolder && file.type.startsWith('image/');
              const isDragging = draggingId === file.id;

              return (
                <div
                  key={file.id}
                  draggable
                  onDragStart={(e) => handleItemDragStart(e, file)}
                  onDragEnd={(e) => handleItemDragEnd(e, file)}
                  title={`Drag "${file.name}" out to move it`}
                  className={`nook-card-enter group relative flex w-[124px] shrink-0 cursor-grab items-center gap-1.5 rounded-[10px] bg-white/[0.08] p-1.5 transition-all duration-200 active:cursor-grabbing ${
                    isDragging ? 'scale-95 opacity-40' : 'hover:-translate-y-0.5 hover:bg-white/[0.13]'
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[7px] ${
                      file.isFolder ? 'bg-sky-500/20 text-sky-300' : 'bg-white/10 text-white/70'
                    }`}
                  >
                    {file.isFolder ? (
                      <Folder className="h-4 w-4 fill-sky-400/30" />
                    ) : isImg ? (
                      <img
                        src={file.url}
                        alt={file.name}
                        draggable={false}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <FileText className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[10.5px] font-medium text-white/90">{file.name}</p>
                    <p className="truncate font-mono text-[9px] tabular-nums text-white/45">
                      {file.isFolder
                        ? `${file.itemCount ?? 0} ${file.itemCount === 1 ? 'file' : 'files'}`
                        : formatBytes(file.size)}
                    </p>
                  </div>
                  {!file.isFolder && file.url && (
                    <a
                      href={file.url}
                      download={file.name}
                      aria-label={`Download ${file.name}`}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute right-5 top-0.5 rounded-full bg-black/75 p-0.5 text-white/75 opacity-0 transition-opacity hover:text-white group-hover:opacity-100"
                    >
                      <ArrowDownToLine className="h-2.5 w-2.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveFile(file.id);
                    }}
                    aria-label={`Remove ${file.name}`}
                    className="absolute right-0.5 top-0.5 rounded-full bg-black/75 p-0.5 text-white/75 opacity-0 transition-opacity hover:text-rose-400 group-hover:opacity-100"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Share Platform Bar */}
      <div className="flex items-center justify-between gap-2 rounded-[10px] bg-white/[0.06] px-2 py-1.5">
        <button
          type="button"
          onClick={() => setPickerOpen((o) => !o)}
          className="flex items-center gap-1.5 rounded-[7px] px-1.5 py-0.5 text-[11px] font-medium text-white/88 transition-colors hover:bg-white/10"
          aria-label="Change sharing app"
          aria-expanded={pickerOpen}
        >
          <ShareAppIcon name={shareApp} />
          <span>{shareApp}</span>
          <ChevronDown
            className={`h-3 w-3 text-white/45 transition-transform duration-250 ease-[cubic-bezier(0.28,1.32,0.44,1)] ${
              pickerOpen ? 'rotate-180' : 'rotate-0'
            }`}
          />
        </button>

        {statusMsg ? (
          <span className="nook-toast-enter truncate text-[10.5px] font-medium text-emerald-400">
            {statusMsg}
          </span>
        ) : (
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1 rounded-[7px] bg-white px-2.5 py-1 text-[10.5px] font-semibold text-black transition-all duration-200 hover:scale-[1.03] hover:opacity-95 active:scale-92"
          >
            <Send className="h-2.5 w-2.5" />
            <span>{files.length > 0 ? `Share (${files.length})` : 'Share'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
