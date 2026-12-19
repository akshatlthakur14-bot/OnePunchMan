import { Component, type ReactNode } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';
import { isChunkLoadError } from '@/lib/lazy';

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    if (import.meta.env.DEV) console.error(error);
  }

  render() {
    if (this.state.error && isChunkLoadError(this.state.error)) {
      return (
        <EmptyState
          icon={<AlertTriangle />}
          title="FORGE was updated"
          description="A newer version of the app is available. Reload to continue."
          action={
            <Button onClick={() => window.location.reload()}>Reload</Button>
          }
        />
      );
    }
    if (this.state.error) {
      return (
        <EmptyState
          icon={<AlertTriangle />}
          title="This screen hit a snag"
          description="Something went wrong rendering this page. Your progress is still safe locally."
          action={
            <Button
              onClick={() => this.setState({ error: null })}
              variant="secondary"
            >
              Try again
            </Button>
          }
        />
      );
    }
    return this.props.children;
  }
}
