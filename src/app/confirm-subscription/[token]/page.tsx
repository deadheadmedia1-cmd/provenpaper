import ConfirmSubscriptionClient from "@/components/ConfirmSubscriptionClient";
import PortalChrome from "@/components/PortalChrome";

export const dynamic = "force-dynamic";

export default async function ConfirmSubscriptionPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  return (
    <PortalChrome>
      <ConfirmSubscriptionClient token={token} />
    </PortalChrome>
  );
}
