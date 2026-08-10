import { getAuthSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { Sidebar } from "@/components/sidebar";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAuthSession();

  if (!session) {
    redirect("/login");
  }

  const workspace = await db.workspace.findUnique({
    where: { id: session.user.workspaceId },
    select: { name: true },
  });

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-slate-50/70 text-slate-900">
      <Sidebar
        user={{
          name: session.user.name,
          email: session.user.email,
          role: session.user.role,
        }}
        workspaceName={workspace?.name || "My Workspace"}
      />
      <main className="flex-1 lg:h-screen lg:overflow-y-auto px-4 py-6 sm:px-6 lg:px-10">
        <div className="max-w-7xl mx-auto py-4">
          {children}
        </div>
      </main>
    </div>
  );
}
