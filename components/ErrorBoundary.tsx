'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Ocorreu um erro inesperado na interface.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          friendly = `Erro de operação (${parsed.operationType ?? 'dados'}): ${parsed.error}`;
        }
      } catch {
        // Keep plain string message
      }

      return (
        <div className="min-h-screen bg-[#060708] text-zinc-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#101312] border border-white/10 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-emerald-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-lg font-semibold text-white">Algo interrompeu a operação</h2>
            </div>
            <p className="text-sm text-zinc-400 leading-relaxed break-words">{friendly}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-400 text-[#04140B] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-emerald-300 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Recarregar visualização
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
