import { Suspense, useEffect } from 'react';
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router';
import { Toaster, toast } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppShell } from '@/app/app-shell';
import { RewardLayer } from '@/components/reward-layer';
import { useForgeStore } from '@/store/useForgeStore';
import { useMotionSetting } from '@/hooks/useMotionSetting';
import { useReconcile } from '@/hooks/useReconcile';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBoundary } from '@/components/error-boundary';
import { lazyPage, markAppLoaded } from '@/lib/lazy';

const HomePage = lazyPage(() => import('@/pages/home'));
const TodayPage = lazyPage(() => import('@/pages/today'));
const QuestsPage = lazyPage(() => import('@/pages/quests'));
const AnalyticsPage = lazyPage(() => import('@/pages/analytics'));
const CharacterPage = lazyPage(() => import('@/pages/character'));
const CoachPage = lazyPage(() => import('@/pages/coach'));
const ProfilePage = lazyPage(() => import('@/pages/profile'));
const OnboardingPage = lazyPage(() => import('@/pages/onboarding'));
const FocusPage = lazyPage(() => import('@/pages/focus'));
const SaitamaPage = lazyPage(() => import('@/pages/saitama'));

function PageFallback() {
  return (
    <div className="flex flex-col gap-4" aria-busy>
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-40 w-full rounded-lg" />
      <Skeleton className="h-24 w-full rounded-lg" />
    </div>
  );
}

function RequireUser({ children }: { children: React.ReactNode }) {
  const user = useForgeStore((s) => s.user);
  const location = useLocation();
  if (!user)
    return <Navigate to="/welcome" replace state={{ from: location }} />;
  return <>{children}</>;
}

function Boot() {
  useMotionSetting();
  useReconcile();
  useEffect(() => {
    markAppLoaded();
  }, []);
  useEffect(() => {
    const onError = () =>
      toast.error(
        'FORGE could not save to this browser. Your changes stay in memory for this session.',
      );
    window.addEventListener('forge:storage-error', onError);
    return () => window.removeEventListener('forge:storage-error', onError);
  }, []);
  return null;
}

function SaitamaFab() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/saitama') || pathname.startsWith('/focus'))
    return null;
  return (
    <Link
      to="/saitama"
      aria-label="Ask Saitama, the One Punch Man chatbot"
      className="fixed right-4 bottom-24 z-40 flex items-center gap-2 rounded-full bg-[#f5c518] px-4 py-2.5 text-sm font-semibold text-black shadow-lg ring-2 ring-[#c0392b] transition-transform hover:scale-105 md:bottom-6"
    >
      <span aria-hidden>👊</span> Ask Saitama
    </Link>
  );
}

function Router() {
  const user = useForgeStore((s) => s.user);
  return (
    <Routes>
      <Route
        path="/welcome"
        element={
          user ? (
            <Navigate to="/" replace />
          ) : (
            <Page>
              <OnboardingPage />
            </Page>
          )
        }
      />
      <Route
        path="/saitama"
        element={
          <Page>
            <SaitamaPage />
          </Page>
        }
      />
      <Route
        path="/focus/:habitId"
        element={
          <RequireUser>
            <Page>
              <FocusPage />
            </Page>
          </RequireUser>
        }
      />
      <Route
        element={
          <RequireUser>
            <AppShell />
          </RequireUser>
        }
      >
        <Route
          index
          element={
            <Page>
              <HomePage />
            </Page>
          }
        />
        <Route
          path="today"
          element={
            <Page>
              <TodayPage />
            </Page>
          }
        />
        <Route
          path="quests"
          element={
            <Page>
              <QuestsPage />
            </Page>
          }
        />
        <Route
          path="analytics"
          element={
            <Page>
              <AnalyticsPage />
            </Page>
          }
        />
        <Route
          path="character"
          element={
            <Page>
              <CharacterPage />
            </Page>
          }
        />
        <Route
          path="coach"
          element={
            <Page>
              <CoachPage />
            </Page>
          }
        />
        <Route
          path="profile"
          element={
            <Page>
              <ProfilePage />
            </Page>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageFallback />}>{children}</Suspense>
    </ErrorBoundary>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <TooltipProvider delayDuration={300}>
        <Boot />
        <Router />
        <SaitamaFab />
        <RewardLayer />
        <Toaster
          position="top-center"
          theme="dark"
          offset={72}
          toastOptions={{
            className: 'bg-bg-elevated text-fg hairline shadow-lg rounded-lg',
            duration: 3200,
          }}
        />
      </TooltipProvider>
    </BrowserRouter>
  );
}
