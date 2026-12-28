import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    let friendly = 'Something unexpected happened on our side.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) {
        friendly = parsed.error.includes('permission')
          ? 'You do not have permission to access that saved item.'
          : parsed.error;
      }
    } catch {
      if (error.message && error.message.length < 180) {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Bob ErrorBoundary caught error:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black text-[#F5F2EC] flex flex-col items-center justify-center px-6 text-center">
          <h1 className="font-bob-display text-3xl mb-3">Bob tripped over a cable.</h1>
          <p className="text-sm text-[#8C8C92] max-w-md mb-6">{this.state.message}</p>
          <button
            type="button"
            onClick={this.handleReload}
            className="inline-flex items-center gap-2 rounded-full bg-[#E0472E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#EE563C] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reload</span>
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
