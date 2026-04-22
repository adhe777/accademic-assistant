import React, { createContext, useContext, useState, useCallback, ReactNode, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, X, Info, Bell, AlertTriangle } from 'lucide-react';

type NotificationType = 'success' | 'error' | 'info' | 'warning';

interface Notification {
  id: string;
  message: string;
  type: NotificationType;
}

interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

interface NotificationContextType {
  showNotification: (message: string, type?: NotificationType) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }: { children: ReactNode }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<{
    options: ConfirmOptions;
    resolve: (value: boolean) => void;
  } | null>(null);

  const showNotification = useCallback((message: string, type: NotificationType = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setNotifications((prev) => [...prev, { id, message, type }]);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 5000);
  }, []);

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      setConfirmDialog({ options, resolve });
    });
  }, []);

  const handleConfirmResult = (result: boolean) => {
    if (confirmDialog) {
      confirmDialog.resolve(result);
      setConfirmDialog(null);
    }
  };

  const removeNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <NotificationContext.Provider value={{ showNotification, confirm }}>
      {children}
      
      {/* Confirmation Modal */}
      <AnimatePresence>
        {confirmDialog && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md overflow-hidden rounded-3xl border border-white/10 shadow-2xl"
              style={{ background: 'linear-gradient(135deg, #0d1117, #161b22)' }}
            >
              <div className="h-1 w-full bg-gradient-to-r from-violet-600 via-fuchsia-500 to-indigo-500" />
              <div className="p-8">
                <div className="flex items-start gap-5 mb-8">
                  <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
                    <AlertTriangle size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-white tracking-tight mb-2 uppercase">
                      {confirmDialog.options.title || 'Confirm Action'}
                    </h3>
                    <p className="text-slate-400 text-sm font-medium leading-relaxed">
                      {confirmDialog.options.message}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleConfirmResult(false)}
                    className="flex-1 px-6 py-3.5 rounded-xl text-xs font-black uppercase tracking-widest text-slate-400 hover:text-white hover:bg-white/5 transition-all duration-300"
                  >
                    {confirmDialog.options.cancelLabel || 'Cancel'}
                  </button>
                  <button
                    onClick={() => handleConfirmResult(true)}
                    className="flex-1 px-6 py-3.5 rounded-xl text-xs font-black uppercase tracking-widest text-white shadow-xl shadow-violet-500/10 hover:shadow-violet-500/20 transition-all duration-300"
                    style={{ background: 'linear-gradient(135deg, #7c3aed, #6d28d9)' }}
                  >
                    {confirmDialog.options.confirmLabel || 'Confirm'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Notification Container */}
      <div className="fixed bottom-8 right-8 z-[9999] flex flex-col gap-4 pointer-events-none">
        <AnimatePresence>
          {notifications.map((n) => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 20, scale: 0.95, transition: { duration: 0.2 } }}
              className="pointer-events-auto flex items-center gap-4 px-6 py-4 rounded-2xl backdrop-blur-2xl border shadow-2xl min-w-[320px] max-w-[450px]"
              style={{
                background: 'linear-gradient(135deg, rgba(13,17,23,0.9), rgba(17,24,39,0.9))',
                borderColor: n.type === 'success' ? 'rgba(16,185,129,0.3)' : 
                             n.type === 'error' ? 'rgba(239,68,68,0.3)' : 
                             n.type === 'warning' ? 'rgba(245,158,11,0.3)' : 'rgba(124,58,237,0.3)',
                boxShadow: n.type === 'success' ? '0 10px 40px -10px rgba(16,185,129,0.2)' :
                           n.type === 'error' ? '0 10px 40px -10px rgba(239,68,68,0.2)' :
                           '0 10px 40px -10px rgba(124,58,237,0.2)'
              }}
            >
              <div className="flex-shrink-0">
                {n.type === 'success' && <CheckCircle2 className="text-emerald-400" size={22} />}
                {n.type === 'error' && <AlertCircle className="text-rose-400" size={22} />}
                {n.type === 'warning' && <AlertTriangle className="text-amber-400" size={22} />}
                {n.type === 'info' && <Bell className="text-violet-400" size={22} />}
              </div>
              
              <div className="flex-1 min-w-0">
                <p className="text-sm font-black text-white tracking-tight leading-snug">
                  {n.message}
                </p>
              </div>

              <button 
                onClick={() => removeNotification(n.id)}
                className="ml-2 p-1 rounded-lg hover:bg-white/5 text-slate-500 hover:text-white transition-all"
              >
                <X size={16} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </NotificationContext.Provider>
  );
};

