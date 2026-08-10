import React from "react";

interface DivProps extends React.HTMLAttributes<HTMLDivElement> {}

export function Card({ children, className, ...props }: DivProps) {
  return (
    <div className={`bg-white border border-slate-200/60 rounded-xl shadow-sm overflow-hidden ${className || ""}`} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ children, className, ...props }: DivProps) {
  return (
    <div className={`px-6 py-4 border-b border-slate-100 flex flex-col gap-1.5 ${className || ""}`} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={`text-base font-bold text-slate-900 tracking-tight ${className || ""}`} {...props}>
      {children}
    </h3>
  );
}

export function CardDescription({ children, className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={`text-xs text-slate-500 font-medium ${className || ""}`} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ children, className, ...props }: DivProps) {
  return (
    <div className={`p-6 ${className || ""}`} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ children, className, ...props }: DivProps) {
  return (
    <div className={`px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-3 ${className || ""}`} {...props}>
      {children}
    </div>
  );
}
