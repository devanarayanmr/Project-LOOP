"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { 
  Infinity, 
  LayoutDashboard, 
  Inbox, 
  TrendingUp, 
  Sparkles, 
  FileText, 
  Settings, 
  LogOut, 
  Menu, 
  X, 
  User as UserIcon,
  ChevronRight
} from "lucide-react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: any[]) {
  return twMerge(clsx(inputs));
}

interface SidebarProps {
  user: {
    name?: string | null;
    email?: string | null;
    role: string;
  };
  workspaceName: string;
}

export function Sidebar({ user, workspaceName }: SidebarProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Feedback Inbox", href: "/inbox", icon: Inbox },
    { name: "Trends & Themes", href: "/trends", icon: TrendingUp },
    { name: "Ask LOOP", href: "/ask", icon: Sparkles, highlight: true },
    { name: "Reports", href: "/reports", icon: FileText },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  const roleColors: Record<string, string> = {
    ADMIN: "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20",
    ANALYST: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
    VIEWER: "bg-slate-500/10 text-slate-400 border border-slate-500/20",
  };

  return (
    <>
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between bg-slate-900 border-b border-slate-800 px-4 py-3 text-white sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <Infinity className="h-6 w-6 text-indigo-400" />
          <span className="font-bold tracking-tight text-white text-lg">LOOP</span>
        </div>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-1 rounded-md text-slate-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
        >
          {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Sidebar Container */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 bg-slate-950 border-r border-slate-900 flex flex-col justify-between transition-transform duration-300 lg:translate-x-0 lg:static lg:h-screen text-slate-300",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div>
          {/* Logo and Workspace Selector */}
          <div className="px-6 py-5 border-b border-slate-900 flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <Infinity className="h-7 w-7 text-indigo-400" />
              <span className="text-xl font-bold tracking-tight text-white">LOOP</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2 bg-slate-900/40 px-2.5 py-1.5 rounded-lg border border-slate-900/60">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
              <span className="font-medium text-slate-400 truncate">{workspaceName}</span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="px-4 py-6 space-y-1">
            {navigation.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
              const Icon = item.icon;

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    "flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group cursor-pointer",
                    isActive
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/50"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={cn(
                        "h-4 w-4 transition-transform group-hover:scale-110",
                        isActive 
                          ? "text-white" 
                          : item.highlight 
                            ? "text-indigo-400 group-hover:text-indigo-300" 
                            : "text-slate-500 group-hover:text-slate-400"
                      )}
                    />
                    <span className={cn(item.highlight && !isActive && "text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-indigo-100 font-semibold")}>
                      {item.name}
                    </span>
                  </div>
                  {isActive && <ChevronRight className="h-3.5 w-3.5 text-white/70" />}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Card & Logout */}
        <div className="p-4 border-t border-slate-900 bg-slate-900/20">
          <div className="flex items-center gap-3 px-2 py-3">
            <div className="h-9 w-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 flex-shrink-0">
              <UserIcon className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">
                {user.name || "User"}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={cn("text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider", roleColors[user.role] || "bg-slate-800 text-slate-400")}>
                  {user.role}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full mt-2 flex items-center justify-center gap-2.5 px-3 py-2 border border-slate-800 hover:border-slate-700 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-900 transition-all cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Mobile Overlay */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden"
        />
      )}
    </>
  );
}
