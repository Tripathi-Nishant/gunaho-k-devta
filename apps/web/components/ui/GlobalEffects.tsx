"use client";

import { usePathname } from "next/navigation";
import { WaxLoader } from "@/components/ui/WaxLoader";
import { WinterSnowCanvas } from "@/components/wonderland/WinterSnowCanvas";

export function GlobalEffects() {
  const pathname = usePathname();
  const showLoader = pathname === "/";

  return (
    <>
      {showLoader && <WaxLoader />}
      <WinterSnowCanvas />
      <div className="film-grain" aria-hidden="true" />
    </>
  );
}
