import { Suspense } from "react";
import { QuizBuilder } from "@/components/QuizBuilder";

export default function BuilderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#090909] text-[#A5A5A5]">
          Loading Quiz Studio...
        </div>
      }
    >
      <QuizBuilder />
    </Suspense>
  );
}

