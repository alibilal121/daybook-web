import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-paper px-6">
          <div className="max-w-md w-full text-center bg-surface rounded-2xl border border-line p-8">
            <div className="text-6xl mb-4">😵</div>
            <h1 className="text-xl font-extrabold text-ink mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-slate mb-6">
              The page failed to load. Try reloading.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="h-12 px-6 rounded-xl bg-emerald-600 text-white font-bold
                         hover:bg-emerald-700 transition"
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
