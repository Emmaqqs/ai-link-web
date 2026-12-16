"use client";

import { Component, ReactNode } from "react";
import { AlertTriangle, RefreshCcw } from "lucide-react";

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
}

interface State {
    hasError: boolean;
    message: string;
}

export class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false, message: "" };
    }

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, message: error.message };
    }

    componentDidCatch(error: Error, info: { componentStack: string }) {
        console.error("[ErrorBoundary]", error, info.componentStack);
    }

    render() {
        if (this.state.hasError) {
            if (this.props.fallback) return this.props.fallback;

            return (
                <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-8">
                    <div className="max-w-md w-full text-center space-y-6">
                        <div className="w-20 h-20 rounded-[2rem] bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto">
                            <AlertTriangle className="w-10 h-10 text-red-400" />
                        </div>
                        <div className="space-y-2">
                            <h2 className="text-2xl font-bold">Algo no salió como esperábamos</h2>
                            <p className="text-gray-500 dark:text-white/60 text-sm leading-relaxed">
                                Hubo un error inesperado. La mayoría de las veces se arregla recargando la página.
                            </p>
                            {this.state.message && (
                                <details className="mt-4 text-left">
                                    <summary className="text-xs text-gray-500 dark:text-white/45 cursor-pointer hover:text-gray-600 dark:text-white/70">Detalles técnicos</summary>
                                    <p className="text-xs text-red-400/80 font-mono bg-gray-100 dark:bg-white/5 px-4 py-2 rounded-xl mt-2 break-all">
                                        {this.state.message}
                                    </p>
                                </details>
                            )}
                        </div>
                        <button
                            onClick={() => window.location.reload()}
                            className="inline-flex items-center gap-2 px-6 py-3 bg-brand text-white font-bold text-sm rounded-2xl shadow-xl shadow-brand/20 hover:brightness-110 active:scale-95 transition-all"
                        >
                            <RefreshCcw className="w-4 h-4" />
                            Recargar página
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
