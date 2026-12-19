import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application Error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBEBF0] text-[#3B1528] flex items-center justify-center p-6">
          <div className="royal-glass-elevated max-w-md w-full rounded-3xl p-8 text-center">
            <h1 className="font-serif text-3xl text-[#3B1528] mb-3">A Brief Pause</h1>
            <p className="text-sm text-[#703E56] leading-relaxed mb-6">
              Something interrupted the moment. Please reload the page to continue your birthday surprise.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rosegold-btn px-6 py-2.5 rounded-full text-xs font-semibold tracking-wider"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
