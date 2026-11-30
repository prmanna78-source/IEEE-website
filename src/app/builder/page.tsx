import { Suspense } from "react";
import { getHostSession } from "@/lib/auth";
import { StudioAccessGate } from "@/components/StudioAccessGate";

export const dynamic = "force-dynamic";

export default async function BuilderPage() {
  const session = await getHostSession();

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#090909] text-[#A5A5A5]">
          Loading Quiz Studio...
        </div>
      }
    >
      <StudioAccessGate initialHostEmail={session?.email ?? null} />
    </Suspense>
  );
}
