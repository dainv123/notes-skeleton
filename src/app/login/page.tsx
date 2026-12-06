import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { getCurrentUser } from "@/lib/auth";

type LoginPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const user = await getCurrentUser();
  const params = await searchParams;
  const nextPath =
    params.next && params.next.startsWith("/") ? params.next : "/notes";

  if (user) {
    redirect(nextPath);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Demo login</h1>
        <p className="text-sm text-zinc-600">
          Auth stub only — replace before production. Seeded user is prefilled.
        </p>
      </div>
      <LoginForm nextPath={nextPath} />
    </div>
  );
}
