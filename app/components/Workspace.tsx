"use client";

import { useState } from "react";
import Chat from "@/app/components/Chat";
import Browse from "@/app/components/Browse";
import Fit from "@/app/components/Fit";

export default function Workspace() {
  const [tab, setTab] = useState<"ask" | "browse" | "fit">("ask");
  return (
    <div className="workspace">
      <div className="tabs" role="tablist" aria-label="Quinn modes">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "ask"}
          className={`tab ${tab === "ask" ? "tab-active" : ""}`}
          onClick={() => setTab("ask")}
        >
          Ask Quinn
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "browse"}
          className={`tab ${tab === "browse" ? "tab-active" : ""}`}
          onClick={() => setTab("browse")}
        >
          Find careers
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "fit"}
          className={`tab ${tab === "fit" ? "tab-active" : ""}`}
          onClick={() => setTab("fit")}
        >
          What fits me
        </button>
      </div>
      <div role="tabpanel">
        {tab === "ask" ? <Chat /> : tab === "browse" ? <Browse /> : <Fit />}
      </div>
    </div>
  );
}
