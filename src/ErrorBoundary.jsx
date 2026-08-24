import React from 'react';

// The app's core content (mind maps, visualizations) is unpredictable
// LLM-generated data rendered through reactflow and a sandboxed iframe.
// Without a boundary, a single render-time exception anywhere in that path
// blanks the entire page with no recovery path. `resetKeys` lets a caller
// force the boundary to try again when its inputs change (e.g. a new topic).
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught an error:', error, info);
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  render() {
    if (this.state.hasError) {
      const { fallbackTitle = 'Something went wrong', fallbackMessage = 'This part of the page hit an unexpected error.' } = this.props;
      return (
        <div role="alert" className="error-boundary-fallback">
          <p className="error-boundary-title">{fallbackTitle}</p>
          <p className="error-boundary-message">{fallbackMessage}</p>
          <button type="button" onClick={() => this.setState({ hasError: false, error: null })}>
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
