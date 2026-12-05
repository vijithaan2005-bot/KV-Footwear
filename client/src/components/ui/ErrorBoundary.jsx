import { Component } from 'react';

// Keeps the page usable if WebGL / 3D fails on a device.
export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err) { console.warn('3D scene disabled:', err?.message); }
  render() { return this.state.failed ? this.props.fallback ?? null : this.props.children; }
}
