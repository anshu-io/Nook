import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="nook-toast-enter fixed bottom-5 left-4 z-50 flex items-center gap-2 rounded-full border border-amber-400/35 bg-[#16181f]/90 px-3 py-1.5 text-[11px] font-medium text-amber-200 shadow-[0_12px_28px_rgba(0,0,0,0.45)] backdrop-blur-xl"
    >
      <WifiOff className="h-3 w-3 text-amber-400" />
      <span>Offline — using cached data</span>
    </div>
  );
}
