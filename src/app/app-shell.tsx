import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Bell, Flame, MoreHorizontal } from 'lucide-react';
import { NAV } from './nav';
import { LogoMark, Wordmark } from '@/components/logo';
import { cn } from '@/lib/utils';
import { useForgeStore } from '@/store/useForgeStore';
import {
  useLevel,
  useStreak,
  useUnreadNotificationCount,
} from '@/store/selectors';
import { NotificationsPanel } from '@/components/notifications-panel';
import { SimpleTooltip } from '@/components/ui/tooltip';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

function SidebarLink({ to, label, icon: Icon }: (typeof NAV)[number]) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        cn(
          'group relative flex h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors',
          isActive
            ? 'bg-surface-2 text-fg'
            : 'text-muted hover:bg-surface-2/60 hover:text-fg',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive ? (
            <motion.span
              layoutId="nav-active"
              className="bg-ember absolute top-2 bottom-2 left-0 w-0.5 rounded-full"
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            />
          ) : null}
          <Icon className="size-[18px]" />
          <span className="hidden xl:inline">{label}</span>
        </>
      )}
    </NavLink>
  );
}

function Sidebar() {
  return (
    <aside className="border-border bg-bg/60 sticky top-0 hidden h-dvh w-[72px] shrink-0 flex-col border-r px-3 py-5 lg:flex xl:w-60">
      <NavLink
        to="/"
        className="mb-6 flex items-center gap-3 px-2"
        aria-label="FORGE home"
      >
        <LogoMark />
        <Wordmark className="hidden text-sm xl:inline" />
      </NavLink>
      <nav className="flex flex-1 flex-col gap-1" aria-label="Primary">
        {NAV.map((item) =>
          item.label.length > 8 ? (
            <SimpleTooltip key={item.to} content={item.label} side="right">
              <div>
                <SidebarLink {...item} />
              </div>
            </SimpleTooltip>
          ) : (
            <SidebarLink key={item.to} {...item} />
          ),
        )}
      </nav>
      <p className="text-2xs text-faint hidden px-2 xl:block">
        Forge your habits. Forge yourself.
      </p>
    </aside>
  );
}

function BottomNav() {
  const primary = NAV.filter((n) => n.mobile).slice(0, 4);
  const overflow = NAV.filter((n) => !primary.includes(n));
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const moreActive = overflow.some((i) => location.pathname.startsWith(i.to));
  return (
    <nav
      className="glass border-border fixed inset-x-0 bottom-0 z-40 border-t lg:hidden"
      aria-label="Primary"
      style={{ paddingBottom: 'var(--safe-bottom)' }}
    >
      <ul className="grid h-[var(--nav-height)] grid-cols-5">
        {primary.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'text-2xs flex h-full flex-col items-center justify-center gap-1 font-medium transition-colors',
                  isActive ? 'text-ember' : 'text-subtle',
                )
              }
            >
              <Icon className="size-[22px]" />
              {label}
            </NavLink>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            className={cn(
              'text-2xs flex h-full w-full flex-col items-center justify-center gap-1 font-medium transition-colors',
              moreActive ? 'text-ember' : 'text-subtle',
            )}
          >
            <MoreHorizontal className="size-[22px]" />
            More
          </button>
        </li>
      </ul>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="sm" hideClose>
          <DialogHeader>
            <DialogTitle>More</DialogTitle>
          </DialogHeader>
          <DialogBody className="pb-[calc(var(--safe-bottom)+1.25rem)]">
            <ul className="grid grid-cols-3 gap-2">
              {overflow.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'hairline flex flex-col items-center gap-2 rounded-lg px-3 py-4 text-xs font-medium transition-colors',
                        isActive
                          ? 'bg-ember/10 text-ember'
                          : 'bg-surface text-muted hover:bg-surface-2',
                      )
                    }
                  >
                    <Icon className="size-6" />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </nav>
  );
}

function Header() {
  const user = useForgeStore((s) => s.user);
  const level = useLevel();
  const streak = useStreak();
  const unread = useUnreadNotificationCount();
  const [open, setOpen] = useState(false);
  return (
    <header
      className="glass border-border sticky top-0 z-30 border-b"
      style={{ paddingTop: 'var(--safe-top)' }}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <NavLink
          to="/"
          className="flex items-center gap-2 lg:hidden"
          aria-label="FORGE home"
        >
          <LogoMark size={26} />
          <Wordmark className="text-xs" />
        </NavLink>
        <div className="flex-1" />
        <NavLink
          to="/character"
          className="bg-surface-2 hairline hover:bg-surface-3 flex items-center gap-2 rounded-full py-1 pr-3 pl-1.5 text-xs font-semibold transition-colors"
          aria-label={`Level ${level.level}, ${level.rank}`}
        >
          <span className="bg-ember text-2xs tnum flex size-6 items-center justify-center rounded-full text-[oklch(0.15_0.02_45)]">
            {level.level}
          </span>
          <span className="hidden tracking-wide sm:inline">{level.rank}</span>
        </NavLink>
        <div
          className={cn(
            'tnum flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
            streak.atRisk ? 'bg-gold/10 text-gold' : 'bg-ember/10 text-ember',
          )}
          aria-label={`${streak.current}-day streak${streak.atRisk ? ', at risk' : ''}`}
          title={
            streak.atRisk
              ? 'Streak at risk — complete a habit today'
              : 'Current streak'
          }
        >
          <Flame className="size-3.5" />
          {streak.current}
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-muted hover:bg-surface-2 hover:text-fg relative flex size-9 items-center justify-center rounded-full transition-colors"
          aria-label={
            unread ? `Notifications, ${unread} unread` : 'Notifications'
          }
        >
          <Bell className="size-[18px]" />
          {unread > 0 ? (
            <span className="bg-ember ring-bg absolute top-1.5 right-1.5 size-2 rounded-full ring-2" />
          ) : null}
        </button>
        <NavLink
          to="/profile"
          className="bg-surface-2 hairline flex size-9 items-center justify-center rounded-full text-base"
          aria-label="Profile"
        >
          {user?.avatar ?? '⚒️'}
        </NavLink>
      </div>
      <NotificationsPanel open={open} onOpenChange={setOpen} />
    </header>
  );
}

export function AppShell() {
  const location = useLocation();
  const reduce = useReducedMotion();
  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main
          className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-[calc(var(--nav-height)+var(--safe-bottom)+1.5rem)] sm:px-6 lg:pb-10"
          id="main"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
