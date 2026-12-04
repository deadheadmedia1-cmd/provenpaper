import PortalChrome from "@/components/PortalChrome";
import UnsubscribeClient from "@/components/UnsubscribeClient";

export const dynamic = "force-dynamic";

export default async function UnsubscribePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  return (
    <PortalChrome>
      <UnsubscribeClient token={token} />
    </PortalChrome>
  );
}
