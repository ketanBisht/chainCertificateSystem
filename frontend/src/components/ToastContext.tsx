import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle, X, Loader2 } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'loading';

interface Toast {
    id: string;
    type: ToastType;
    message: string;
}

interface ToastContextValue {
    showToast: (message: string, type: ToastType) => void;
    hideToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastProvider = ({ children }: { children: ReactNode }) => {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const showToast = useCallback((message: string, type: ToastType) => {
        const id = Math.random().toString(36).substring(2, 9);
        setToasts((prev) => [...prev, { id, type, message }]);

        // Auto-dismiss after 5s unless it's loading
        if (type !== 'loading') {
            setTimeout(() => {
                setToasts((prev) => prev.filter((t) => t.id !== id));
            }, 5000);
        }
    }, []);

    const hideToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={{ showToast, hideToast }}>
            {children}
            {/* Toast Container */}
            <div className="fixed top-6 right-6 z-50 flex flex-col gap-3 pointer-events-none w-full max-w-sm">
                {toasts.map((toast) => (
                    <div
                        key={toast.id}
                        className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl shadow-xl animate-in fade-in slide-in-from-top-5 duration-300 border ${
                            toast.type === 'success'
                                ? 'bg-green-50 text-green-800 border-green-200'
                                : toast.type === 'error'
                                ? 'bg-red-50 text-red-800 border-red-200'
                                : 'bg-white text-ink border-border'
                        }`}
                    >
                        <div className="shrink-0 mt-0.5">
                            {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-green-600" />}
                            {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-red-600" />}
                            {toast.type === 'loading' && <Loader2 className="w-5 h-5 text-muted animate-spin" />}
                        </div>
                        <p className="flex-1 text-sm font-medium leading-relaxed">
                            {toast.message}
                        </p>
                        <button
                            onClick={() => hideToast(toast.id)}
                            className={`shrink-0 p-1 -m-1 rounded-full transition-colors ${
                                toast.type === 'success'
                                    ? 'hover:bg-green-100 text-green-600/80'
                                    : toast.type === 'error'
                                    ? 'hover:bg-red-100 text-red-600/80'
                                    : 'hover:bg-border/50 text-muted'
                            }`}
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    const context = useContext(ToastContext);
    if (context === undefined) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
};
