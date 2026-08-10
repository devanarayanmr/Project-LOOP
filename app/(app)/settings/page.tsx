"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  Settings, 
  User, 
  Building2, 
  Shield, 
  Users, 
  Loader2, 
  AlertCircle,
  CheckCircle,
  Save
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

interface WorkspaceUser {
  id: string;
  name: string | null;
  email: string;
  role: "ADMIN" | "ANALYST" | "VIEWER";
  createdAt: string;
}

export default function SettingsPage() {
  const { data: session, update: updateSession } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";

  // Data states
  const [members, setMembers] = useState<WorkspaceUser[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [loadingWorkspace, setLoadingWorkspace] = useState(true);
  const [workspaceInfo, setWorkspaceInfo] = useState<{ name: string; createdAt: string } | null>(null);

  // Form states
  const [workspaceName, setWorkspaceName] = useState("");
  const [savingWorkspace, setSavingWorkspace] = useState(false);

  // UI notifications
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch Workspace Info
  const fetchWorkspace = async () => {
    setLoadingWorkspace(true);
    try {
      // We can query workspace info from standard route or build details
      const res = await fetch("/api/feedback"); // Helper to check auth
      if (res.ok) {
        // Fetch workspace name from session or simple db query.
        // We'll read it directly from session user workspace metadata or call a details check.
        // For simplicity, we query members and pull the active workspace structure.
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingWorkspace(false);
    }
  };

  // Fetch Workspace Members
  const fetchMembers = async () => {
    if (!isAdmin) return;
    setLoadingMembers(true);
    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const data = await res.json();
        setMembers(data);
      }
    } catch (err) {
      showToast("Failed to load workspace members", "error");
    } finally {
      setLoadingMembers(false);
    }
  };

  useEffect(() => {
    fetchWorkspace();
    fetchMembers();
  }, [isAdmin]);

  // Handle member role updates
  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role: newRole }),
      });

      const data = await res.json();

      if (res.ok) {
        setMembers(prev => prev.map(m => m.id === userId ? { ...m, role: newRole as any } : m));
        showToast("User role updated successfully", "success");
      } else {
        showToast(data.error || "Failed to update role", "error");
      }
    } catch (err) {
      showToast("Error connection to role update endpoint", "error");
    }
  };

  const roleColors: Record<string, string> = {
    ADMIN: "bg-indigo-50 text-indigo-700 border border-indigo-200",
    ANALYST: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    VIEWER: "bg-slate-100 text-slate-700 border border-slate-200",
  };

  return (
    <div className="space-y-6">
      {/* Toast banner */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl border shadow-xl animate-in fade-in slide-in-from-top-4 duration-300 bg-slate-900 text-white border-slate-800">
          <CheckCircle className="h-4.5 w-4.5 text-emerald-400" />
          <span className="text-sm font-semibold">{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500 font-medium mt-1">
          Manage your personal account parameters and view workspace team assignments.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Personal Profile & Workspace Details */}
        <div className="lg:col-span-1 space-y-6">
          {/* User profile */}
          <Card className="border border-slate-200/50 shadow-sm">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="flex items-center gap-2">
                <User className="h-4.5 w-4.5 text-indigo-500" /> Account Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4 text-sm text-slate-700">
              <div>
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Full Name</span>
                <span className="block mt-1 font-semibold text-slate-800">{session?.user?.name || "N/A"}</span>
              </div>
              <div>
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email Address</span>
                <span className="block mt-1 font-semibold text-slate-800">{session?.user?.email || "N/A"}</span>
              </div>
              <div>
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Role</span>
                <span className={`inline-block mt-2 text-[10px] font-bold px-2 py-0.5 border rounded-lg uppercase tracking-wider ${
                  roleColors[session?.user?.role || "VIEWER"]
                }`}>
                  {session?.user?.role}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Workspace meta details */}
          <Card className="border border-slate-200/50 shadow-sm">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-4.5 w-4.5 text-indigo-500" /> Workspace Information
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4 text-sm text-slate-700">
              <div>
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Workspace ID</span>
                <code className="block mt-1.5 p-2 bg-slate-50 border border-slate-100 rounded text-xs select-all text-slate-600 font-mono">
                  {session?.user?.workspaceId || "N/A"}
                </code>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Member Management Grid */}
        <div className="lg:col-span-2">
          {isAdmin ? (
            <Card className="border border-slate-200/50 shadow-sm">
              <CardHeader className="border-b border-slate-100 flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-slate-800">
                    <Users className="h-4.5 w-4.5 text-indigo-500" /> Team Members
                  </CardTitle>
                  <CardDescription>
                    Assign or change user roles. Workspace data is strictly isolated between tenants.
                  </CardDescription>
                </div>
              </CardHeader>
              
              <CardContent className="p-0">
                {loadingMembers ? (
                  <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <span className="text-xs font-semibold">Loading members archive...</span>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-slate-600">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          <th className="px-6 py-3.5">Name</th>
                          <th className="px-6 py-3.5">Email</th>
                          <th className="px-6 py-3.5">Role</th>
                          <th className="px-6 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs font-medium">
                        {members.map((member) => (
                          <tr key={member.id} className="hover:bg-slate-50/40">
                            <td className="px-6 py-4 font-bold text-slate-900">
                              {member.name || "N/A"}
                            </td>
                            <td className="px-6 py-4 text-slate-500">
                              {member.email}
                            </td>
                            <td className="px-6 py-4">
                              <span className={`text-[9px] font-bold px-2 py-0.5 border rounded uppercase tracking-wider ${
                                roleColors[member.role]
                              }`}>
                                {member.role}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              {member.id === session?.user?.id ? (
                                <span className="text-[10px] text-slate-400 italic">Current User</span>
                              ) : (
                                <select
                                  value={member.role}
                                  onChange={(e) => handleRoleChange(member.id, e.target.value)}
                                  className="px-2 py-1 bg-white border border-slate-200 rounded text-xs text-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 cursor-pointer"
                                >
                                  <option value="ADMIN">Admin</option>
                                  <option value="ANALYST">Analyst</option>
                                  <option value="VIEWER">Viewer</option>
                                </select>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="border border-slate-200/50 shadow-sm bg-slate-50/20">
              <CardContent className="p-8 text-center flex flex-col items-center justify-center gap-3">
                <div className="p-3.5 bg-slate-100 rounded-full border border-slate-200 text-slate-400">
                  <Shield className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Administrator Access Required</h3>
                <p className="text-xs text-slate-500 max-w-sm">
                  You are currently logged in as a <strong>{session?.user?.role}</strong>. Only workspace Administrators can manage team members, assign permissions, or review workspace settings.
                </p>
              </CardContent>
            </Card>
          )}
        </div>

      </div>
    </div>
  );
}
