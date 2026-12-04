import Link from "next/link";
import { Brand } from "@/components/Icon";
import OwnerUpdatePasswordForm from "@/components/owner/OwnerUpdatePasswordForm";

export const dynamic = "force-dynamic";

export default function OwnerUpdatePasswordPage() {
  return (
    <div className="portal-shell">
      <header className="portal-header">
        <Brand light href="/" />
        <Link href="/owner/">Owner sign in</Link>
      </header>
      <main className="portal-main">
        <OwnerUpdatePasswordForm />
      </main>
    </div>
  );
}
