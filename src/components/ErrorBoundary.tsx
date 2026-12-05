import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="sky-bg-classic flex h-dvh w-screen items-center justify-center p-5">
          <div className="card-glossy max-w-sm rounded-[32px] p-6 text-center">
            <h1 className="font-display text-2xl font-extrabold text-[#4A1C88]">
              Oops! Something went wrong
            </h1>
            <p className="mt-2 text-sm font-medium text-[#475569]">
              A temporary glitch interrupted the game. Tap below to reload cleanly.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-candy-gold mt-5 inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 font-display text-lg font-extrabold"
            >
              <RotateCcw className="h-5 w-5" />
              <span>Reload Game</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
