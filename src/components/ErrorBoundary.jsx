// A crash in one page shows a friendly message with a Reload button instead of a blank screen.
import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error, info) {
    console.error('Page crashed:', error, info?.componentStack) // for you in the console only; visitors see the message below
  }

  componentDidUpdate(prev) {
    // moving to another page gives it a fresh start
    if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false })
  }

  render() {
    if (!this.state.failed) return this.props.children
    if (this.props.quiet) return null // for small extras such as the footer: just leave them out
    return (
      <section className="page center error-box" role="alert">
        <h2>Something went wrong</h2>
        <p className="muted">Please reload the page. If it keeps happening, try again in a little while.</p>
        <button className="btn" onClick={() => window.location.reload()}>Reload</button>
      </section>
    )
  }
}
