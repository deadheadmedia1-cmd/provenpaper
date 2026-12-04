import Link from "next/link";
import { Brand } from "@/components/Icon";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasSupabaseAdmin } from "@/lib/supabase/admin";
import OwnerDashboard from "@/components/owner/OwnerDashboard";
import OwnerLoginForm from "@/components/owner/OwnerLoginForm";

export const dynamic = "force-dynamic";

export default async function OwnerPage() {
  if (!hasSupabaseAdmin()) {
    return (
      <div className="portal-shell">
        <header className="portal-header">
          <Brand light href="/" />
          <Link href="/">Back to site</Link>
        </header>
        <main className="portal-main">
          <div className="portal-card owner-login-card">
            <h2>Configure Supabase</h2>
            <p className="portal-meta">
              Set <code>NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and{" "}
              <code>SUPABASE_SERVICE_ROLE_KEY</code>, then apply{" "}
              <code>supabase/migrations/20261020_001_initial.sql</code>.
            </p>
          </div>
        </main>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="portal-shell">
      <header className="portal-header">
        <Brand light href="/" />
        <Link href="/">Back to site</Link>
      </header>
      <main className="portal-main">
        {user ? <OwnerDashboard /> : <OwnerLoginForm />}
      </main>
    </div>
  );
}
