"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Chat from "@/app/components/Chat";
import Browse from "@/app/components/Browse";
import Fit from "@/app/components/Fit";
import Bridge from "@/app/components/Bridge";

const MODE_TITLE: Record<"ask" | "browse" | "fit" | "bridge", string> = {
  ask: "Ask a career question",
  browse: "Find careers by filter",
  fit: "See what fits you",
  bridge: "Switch to a new field",
};

export default function Workspace({
  launcher = false,
  initialQ,
  initialTab = "ask",
}: {
  launcher?: boolean;
  initialQ?: string;
  initialTab?: "ask" | "browse" | "fit" | "bridge";
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"ask" | "browse" | "fit" | "bridge">(initialTab);
  const go = (t: "ask" | "browse" | "fit" | "bridge") => (launcher ? router.push(`/app?tab=${t}`) : setTab(t));
  return (
    <div className="workspace">
      {!launcher && <h1 className="ws-title">Explore careers with Quinn</h1>}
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
        <button
          type="button"
          role="tab"
          aria-selected={tab === "bridge"}
          className={`tab ${tab === "bridge" ? "tab-active" : ""}`}
          onClick={() => go("bridge")}
        >
          Switch fields
        </button>
      </div>
      <div role="tabpanel">
        {!launcher && <h2 className="ws-mode">{MODE_TITLE[tab]}</h2>}
        {tab === "ask" ? (
          <Chat launcher={launcher} initialQ={initialQ} />
        ) : tab === "browse" ? (
          <Browse />
        ) : tab === "fit" ? (
          <Fit />
        ) : (
          <Bridge />
        )}
      </div>
    </div>
  );
}
