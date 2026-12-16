'use client';

import { Component, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface MapErrorBoundaryProps {
  children: ReactNode;
  fallbackMessage?: string;
}

interface MapErrorBoundaryState {
  hasError: boolean;
}

export class MapErrorBoundary extends Component<
  MapErrorBoundaryProps,
  MapErrorBoundaryState
> {
  override state: MapErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): MapErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(): void {
    // Error details intentionally withheld from UI.
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{
            borderRadius: '16px',
            border: '1px solid #f5c2c7',
            backgroundColor: '#fff5f5',
            padding: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            color: '#9b1c1c',
            fontSize: '0.875rem',
          }}
        >
          <AlertTriangle size={18} aria-hidden="true" />
          <span>
            {this.props.fallbackMessage ??
              'Interactive map could not be displayed right now. Route details remain available.'}
          </span>
        </div>
      );
    }

    return this.props.children;
  }
}
