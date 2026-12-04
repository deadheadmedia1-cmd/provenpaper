import Link from "next/link";
import { Brand } from "@/components/Icon";

export default function PortalChrome({
  children,
  narrow = true,
}: {
  children: React.ReactNode;
  narrow?: boolean;
}) {
  return (
    <div className="portal-shell">
      <header className="portal-header">
        <Brand light href="/" />
        <Link href="/">Home</Link>
      </header>
      <main
        className={
          narrow
            ? "portal-main portal-main-status"
            : "portal-main portal-main-appointment"
        }
      >
        {children}
      </main>
    </div>
  );
}
