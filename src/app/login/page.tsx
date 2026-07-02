import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-semibold">3D Print Everything</h1>
          <p className="text-sm text-muted-foreground">Shop management</p>
        </div>
        <LoginForm callbackUrl={params.callbackUrl} error={params.error} />
      </div>
    </div>
  );
}
