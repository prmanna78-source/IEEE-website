import { HostStage } from "@/components/HostStage";

export default async function HostRoomPage({
  params,
}: {
  params: Promise<{ pin: string }>;
}) {
  const { pin } = await params;
  return <HostStage pin={pin} />;
}

