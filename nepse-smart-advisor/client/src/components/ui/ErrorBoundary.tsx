import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error('ErrorBoundary caught error', error, info);
  }

  handleRetry = () => {
    this.setState({ hasError: false });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-4 bg-red-900/30 border border-red-500/40 rounded-xl text-sm text-red-100 space-y-2">
          <div className="font-semibold">Something went wrong.</div>
          <div className="text-xs text-red-200">Please try refreshing the page. If the problem persists, contact support.</div>
          <button
            onClick={this.handleRetry}
            className="mt-2 inline-flex items-center px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-xs font-medium"
          >
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
