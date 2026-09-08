import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { BellOff } from 'lucide-react';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useForgeStore } from '@/store/useForgeStore';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/utils';

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.round(diff / 60_000);
  if (m < 1) return 'now';
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.round(h / 24)}d`;
}

export function NotificationsPanel({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const notifications = useForgeStore((s) => s.notifications);
  const markRead = useForgeStore((s) => s.markNotificationsRead);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(markRead, 1200);
    return () => clearTimeout(t);
  }, [open, markRead]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Notifications</DialogTitle>
          <DialogDescription>
            Quiet by design. Only what matters.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="pb-6">
          {notifications.length === 0 ? (
            <EmptyState
              compact
              icon={<BellOff />}
              title="All quiet"
              description="Streak risks, quest progress and boss updates will appear here."
            />
          ) : (
            <ul className="flex flex-col gap-1">
              {notifications.slice(0, 30).map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenChange(false);
                      if (n.to) navigate(n.to);
                    }}
                    className={cn(
                      'hover:bg-surface-2 flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors',
                    )}
                  >
                    <span
                      className={cn(
                        'mt-1.5 size-2 shrink-0 rounded-full',
                        n.readAt ? 'bg-surface-3' : 'bg-ember',
                      )}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">
                        {n.title}
                      </span>
                      <span className="text-muted block text-xs">{n.body}</span>
                    </span>
                    <span className="text-2xs text-faint tnum">
                      {timeAgo(n.createdAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
