import React from "react";
import { X } from "lucide-react";

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export function Dialog({ isOpen, onClose, children }: DialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Overlay */}
      <div 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" 
        onClick={onClose} 
      />
      
      {/* Dialog content */}
      <div className="relative bg-white border border-slate-200 rounded-2xl shadow-xl max-w-lg w-full mx-4 overflow-hidden z-10 animate-in fade-in-50 zoom-in-95 duration-200">
        <button 
          onClick={onClose} 
          className="absolute top-4.5 right-4.5 text-slate-400 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-100 transition-all cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
        {children}
      </div>
    </div>
  );
}

interface ContentProps {
  children: React.ReactNode;
  className?: string;
}

export function DialogContent({ children, className }: ContentProps) {
  return <div className={`p-6 ${className || ""}`}>{children}</div>;
}

export function DialogHeader({ children, className }: ContentProps) {
  return <div className={`mb-4 flex flex-col gap-1 ${className || ""}`}>{children}</div>;
}

export function DialogTitle({ children, className }: ContentProps) {
  return <h2 className={`text-lg font-bold text-slate-900 tracking-tight ${className || ""}`}>{children}</h2>;
}

export function DialogDescription({ children, className }: ContentProps) {
  return <p className={`text-xs text-slate-500 font-medium ${className || ""}`}>{children}</p>;
}

export function DialogFooter({ children, className }: ContentProps) {
  return <div className={`mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4 ${className || ""}`}>{children}</div>;
}
