import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center font-sans">
          <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-6">
            <span className="text-red-500 text-4xl font-black">!</span>
          </div>
          <h1 className="text-3xl font-black text-white mb-4 tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-slate-500">SYSTEM CRASH</h1>
          <p className="text-slate-400 mb-8 max-w-md">
            The celestial engine encountered a fatal error. We've logged the incident and are working on a fix.
          </p>
          <div className="bg-black/50 p-4 rounded-xl border border-white/10 mb-8 w-full max-w-lg overflow-auto text-left">
            <code className="text-red-400 text-xs whitespace-pre-wrap">
              {this.state.error?.toString()}
            </code>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-black px-8 py-4 rounded-2xl transition-all active:scale-95 shadow-lg shadow-indigo-500/50"
          >
            REBOOT ENGINE
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
