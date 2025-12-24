// app/vaults/page.tsx
"use client";

import React from "react";
import Vaults from "@/components/vaults/Vaults";

export default function VaultsPage() {
  return (
    <main className="overflow-y-auto text-[#d8e1f2] p-4 md:p-6">
      <div className="max-w-[1400px] mx-auto">
        <Vaults />
      </div>
    </main>
  );
}
