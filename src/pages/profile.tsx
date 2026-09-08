import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Download, Shield, Upload, Trash2, Bell, Zap } from 'lucide-react';
import type { Difficulty } from '@/domain';
import {
  DEFAULT_XP_TABLE,
  DIFFICULTY_LABEL,
  DIFFICULTY_ORDER,
  SHIELD_EARN_EVERY,
  formatDate,
} from '@/domain';
import { useForgeStore } from '@/store/useForgeStore';
import { useLevel, useStreak } from '@/store/selectors';
import { PageHeader } from '@/components/page-header';
import { Card, SectionHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input, Segmented } from '@/components/ui/input';
import { SwitchRow } from '@/components/ui/switch';
import { Stat } from '@/components/ui/stat';
import { cn, formatNumber } from '@/lib/utils';
import { requestNotificationPermission } from '@/lib/notifications';

const AVATARS = ['⚒️', '🔥', '🛡️', '⚡', '🗡️', '🏔️', '🌊', '🌱'];

export default function ProfilePage() {
  const user = useForgeStore((s) => s.user);
  const settings = useForgeStore((s) => s.settings);
  const shields = useForgeStore((s) => s.shields);
  const completions = useForgeStore((s) => s.completions);
  const updateSettings = useForgeStore((s) => s.updateSettings);
  const updateProfile = useForgeStore((s) => s.updateProfile);
  const exportData = useForgeStore((s) => s.exportData);
  const importData = useForgeStore((s) => s.importData);
  const resetAll = useForgeStore((s) => s.resetAll);
  const level = useLevel();
  const streak = useStreak();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(user?.name ?? '');
  const [confirmReset, setConfirmReset] = useState(false);

  if (!user) return null;

  const doExport = () => {
    try {
      const blob = new Blob([exportData()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `forge-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Backup exported');
    } catch {
      toast.error(
        'Could not export right now. Your data is still safe locally.',
      );
    }
  };

  const doImport = async (file: File) => {
    try {
      const text = await file.text();
      if (importData(text)) toast.success('Backup restored');
      else toast.error("That file doesn't look like a FORGE backup.");
    } catch {
      toast.error('Could not read that file.');
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Profile"
        title={user.name}
        description={`Forging since ${formatDate(user.createdAt.slice(0, 10), { month: 'long', day: 'numeric', year: 'numeric' })}`}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Level" value={level.level} hint={level.rank} />
        <Stat label="Total XP" value={formatNumber(level.totalXP)} />
        <Stat label="Longest streak" value={streak.longest} hint="days" />
        <Stat
          label="Sessions"
          value={formatNumber(completions.length)}
          hint="completed"
        />
      </div>

      <section id="shields" aria-labelledby="shields-title">
        <SectionHeader
          title={<span id="shields-title">Forge Shields</span>}
          eyebrow="Streak protection"
        />
        <Card className="flex flex-wrap items-center gap-5 p-5">
          <div
            className="flex items-center gap-1.5"
            aria-label={`${shields.available} of ${shields.max} shields`}
          >
            {Array.from({ length: shields.max }, (_, i) => (
              <span
                key={i}
                className={cn(
                  'flex size-11 items-center justify-center rounded-md',
                  i < shields.available
                    ? 'bg-sky/15 text-sky'
                    : 'bg-surface-2 text-faint',
                )}
              >
                <Shield className="size-5" />
              </span>
            ))}
          </div>
          <div className="min-w-0 flex-1 text-sm">
            <div className="tnum font-semibold">
              {shields.available} / {shields.max} available
            </div>
            <p className="text-muted">
              A shield protects one missed day. Earn one every{' '}
              {SHIELD_EARN_EVERY} streak days ({shields.earnedFromStreakDays}/
              {SHIELD_EARN_EVERY} towards the next).
              {shields.used.length > 0
                ? ` Used ${shields.used.length} so far.`
                : ''}
            </p>
          </div>
          <SwitchRow
            id="auto-shield"
            label="Auto-protect"
            description="Use a shield automatically when a streak of 3+ would break."
            checked={settings.autoShield}
            onCheckedChange={(v) => updateSettings({ autoShield: v })}
          />
        </Card>
      </section>

      <section aria-labelledby="identity-title">
        <SectionHeader title={<span id="identity-title">Identity</span>} />
        <Card className="flex flex-col gap-4 p-5">
          <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <Field label="Name" htmlFor="profile-name">
              <div className="flex gap-2">
                <Input
                  id="profile-name"
                  value={name}
                  maxLength={32}
                  onChange={(e) => setName(e.target.value)}
                />
                <Button
                  variant="secondary"
                  disabled={name.trim() === user.name || !name.trim()}
                  onClick={() => {
                    updateProfile({ name: name.trim() });
                    toast.success('Name updated');
                  }}
                >
                  Save
                </Button>
              </div>
            </Field>
            <div>
              <div className="text-muted mb-1.5 text-xs font-medium">Sigil</div>
              <div
                className="flex flex-wrap gap-1.5"
                role="radiogroup"
                aria-label="Avatar"
              >
                {AVATARS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    role="radio"
                    aria-checked={user.avatar === a}
                    aria-label={`Avatar ${a}`}
                    onClick={() => updateProfile({ avatar: a })}
                    className={cn(
                      'flex size-10 items-center justify-center rounded-md text-lg transition-all',
                      user.avatar === a
                        ? 'bg-ember/15 ring-ember ring-2'
                        : 'bg-surface hover:bg-surface-2',
                    )}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div>
            <div className="text-muted mb-1.5 text-xs font-medium">
              Ambition
            </div>
            <Segmented
              ariaLabel="Ambition"
              value={user.ambition}
              onChange={(v) => updateProfile({ ambition: v })}
              options={[
                { value: 'casual', label: 'Casual' },
                { value: 'balanced', label: 'Balanced' },
                { value: 'relentless', label: 'Relentless' },
              ]}
            />
          </div>
        </Card>
      </section>

      <section aria-labelledby="prefs-title">
        <SectionHeader title={<span id="prefs-title">Preferences</span>} />
        <Card className="divide-border divide-y px-5">
          <SwitchRow
            id="notifications"
            label="Notifications"
            description="In-app nudges for streak risk, perfect days and quest progress. Browser notifications where supported."
            checked={settings.notificationsEnabled}
            onCheckedChange={async (v) => {
              if (v) {
                const granted = await requestNotificationPermission();
                if (!granted)
                  toast(
                    'Browser notifications are blocked. In-app notifications still work.',
                  );
              }
              updateSettings({ notificationsEnabled: v });
            }}
          />
          <div className="py-3">
            <div className="mb-1.5 text-sm font-medium">Motion</div>
            <Segmented
              ariaLabel="Motion"
              value={settings.reducedMotion}
              onChange={(v) => updateSettings({ reducedMotion: v })}
              options={[
                { value: 'system', label: 'Follow system' },
                { value: 'off', label: 'Full' },
                { value: 'on', label: 'Reduced' },
              ]}
            />
          </div>
          <div className="py-3">
            <div className="mb-1.5 text-sm font-medium">Week starts on</div>
            <Segmented<'1' | '0'>
              ariaLabel="Week start"
              value={String(settings.weekStartsOn) as '1' | '0'}
              onChange={(v) =>
                updateSettings({ weekStartsOn: Number(v) as 0 | 1 })
              }
              options={[
                { value: '1', label: 'Monday' },
                { value: '0', label: 'Sunday' },
              ]}
            />
          </div>
        </Card>
      </section>

      <section aria-labelledby="xp-title">
        <SectionHeader
          title={<span id="xp-title">XP values</span>}
          eyebrow="Per difficulty"
          action={
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                updateSettings({ xpTable: { ...DEFAULT_XP_TABLE } })
              }
            >
              Reset
            </Button>
          }
        />
        <Card className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">
          {DIFFICULTY_ORDER.map((d: Difficulty) => (
            <Field key={d} label={DIFFICULTY_LABEL[d]} htmlFor={`xp-${d}`}>
              <div className="relative">
                <Zap className="text-gold pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2" />
                <Input
                  id={`xp-${d}`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={500}
                  className="pl-8"
                  value={settings.xpTable[d]}
                  onChange={(e) => {
                    const n = Math.max(
                      1,
                      Math.min(500, Number(e.target.value) || 1),
                    );
                    updateSettings({
                      xpTable: { ...settings.xpTable, [d]: n },
                    });
                  }}
                />
              </div>
            </Field>
          ))}
        </Card>
      </section>

      <section aria-labelledby="data-title">
        <SectionHeader
          title={<span id="data-title">Your data</span>}
          eyebrow="Stored on this device"
        />
        <Card className="flex flex-col gap-4 p-5">
          <p className="text-muted text-sm">
            FORGE keeps everything in this browser. Export a backup before
            switching devices; cloud sync is on the roadmap.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={doExport}>
              <Download /> Export backup
            </Button>
            <Button
              variant="secondary"
              onClick={() => fileRef.current?.click()}
            >
              <Upload /> Import backup
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="sr-only"
              aria-label="Import backup file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void doImport(f);
                e.target.value = '';
              }}
            />
            <span className="flex-1" />
            {confirmReset ? (
              <div className="flex items-center gap-2">
                <span className="text-rose text-xs">
                  This deletes everything on this device.
                </span>
                <Button
                  variant="danger"
                  onClick={() => {
                    resetAll();
                    toast('Forge reset');
                  }}
                >
                  Confirm reset
                </Button>
                <Button variant="ghost" onClick={() => setConfirmReset(false)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                className="text-rose hover:bg-rose/10 hover:text-rose"
                onClick={() => setConfirmReset(true)}
              >
                <Trash2 /> Reset everything
              </Button>
            )}
          </div>
        </Card>
      </section>

      <p className="text-2xs text-faint flex items-center gap-1.5">
        <Bell className="size-3" /> FORGE v{__APP_VERSION__} · Local-first. Your
        data never leaves this device unless you export it.
      </p>
    </div>
  );
}
