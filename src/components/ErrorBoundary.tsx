import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** Catches unexpected runtime render failures and presents a calm, stack-free recovery surface. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Intentionally silent in browser console to respect privacy and clean output.
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  override render(): ReactNode {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        role="alert"
        className="max-w-lg mx-auto my-16 p-8 rounded-xl notebook-paper text-center space-y-4"
      >
        <AlertTriangle
          className="w-8 h-8 mx-auto text-[var(--signal-danger)]"
          aria-hidden="true"
        />
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
          Something tripped up this view
        </h1>
        <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
          Your local scan history is safe. Reset this screen to return to ScamShield AI.
        </p>
        <button
          type="button"
          onClick={this.handleReset}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent-ink)] text-[var(--accent-ink-contrast)] text-sm font-semibold cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>Reset view</span>
        </button>
      </div>
    );
  }
}
