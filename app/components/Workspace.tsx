"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Chat from "@/app/components/Chat";
import Browse from "@/app/components/Browse";
import Fit from "@/app/components/Fit";

export default function Workspace({
  launcher = false,
  initialQ,
  initialTab = "ask",
}: {
  launcher?: boolean;
  initialQ?: string;
  initialTab?: "ask" | "browse" | "fit";
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"ask" | "browse" | "fit">(initialTab);
  const go = (t: "ask" | "browse" | "fit") => (launcher ? router.push(`/app?tab=${t}`) : setTab(t));
  return (
    <div className="workspace">
      <div className="tabs" role="tablist" aria-label="Quinn modes">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "ask"}
          className={`tab ${tab === "ask" ? "tab-active" : ""}`}
          onClick={() => go("ask")}
        >
          Ask Quinn
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "browse"}
          className={`tab ${tab === "browse" ? "tab-active" : ""}`}
          onClick={() => go("browse")}
        >
          Find careers
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "fit"}
          className={`tab ${tab === "fit" ? "tab-active" : ""}`}
          onClick={() => go("fit")}
        >
          What fits me
        </button>
      </div>
      <div role="tabpanel">
        {tab === "ask" ? <Chat launcher={launcher} initialQ={initialQ} /> : tab === "browse" ? <Browse /> : <Fit />}
      </div>
    </div>
  );
}
