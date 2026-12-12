import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Page unavailable.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-white text-[#111827] flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md w-full border border-[#D1D5DB] rounded-[6px] bg-[#F3F4F6] p-6">
            <h1 className="text-[24px] font-bold text-[#111827]">
              Page unavailable
            </h1>
            <p className="mt-3 text-[18px] font-normal text-[#374151]">
              Reload the page to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-6 py-3"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
