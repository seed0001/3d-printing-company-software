import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Nav } from "@/components/nav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="flex h-screen overflow-hidden">
      <Nav role={session.user.role} name={session.user.name ?? session.user.email ?? ""} />
      <main className="flex-1 overflow-y-auto p-6">
        <div className="h-full">{children}</div>
      </main>
    </div>
  );
}
