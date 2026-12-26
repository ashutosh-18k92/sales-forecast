"use client";

import { memo } from "react";
import HoverTooltipCard from "@/components/ui/HoverTooltipCard";
import LegendList from "@/components/ui/LegendList";
import LiveTicker from "@/components/ui/LiveTicker";
import StatusPills from "@/components/ui/StatusPills";
import IsometricStageCanvas from "./IsometricStageCanvas";
import StagePlaybackBar from "./StagePlaybackBar";
import {
  useStageHeaderModel,
  useStageHoverTooltipModel,
  useStageTickerModel,
} from "./useStageModel";

const StageHeader = memo(function StageHeader() {
  const header = useStageHeaderModel();
  if (!header) return null;

  return (
    <div className="stage-header">
      <StatusPills items={header.pills} />
      <LegendList data={header.legend} />
    </div>
  );
});

const StageTickerOverlay = memo(function StageTickerOverlay() {
  const items = useStageTickerModel();
  if (items.length === 0) return null;
  return <LiveTicker items={items} />;
});

const StageHoverOverlay = memo(function StageHoverOverlay() {
  const tooltip = useStageHoverTooltipModel();
  if (!tooltip) return null;
  return <HoverTooltipCard data={tooltip} />;
});

/**
 * Pure declarative Isometric Stage layout composed from reusable UI primitives
 * and isolated sub-views so 60 FPS canvas frames never re-render the whole card.
 */
const StageView = memo(function StageView() {
  return (
    <section className="stage-card" aria-label="Isometric restaurant simulation">
      <StageHeader />

      <div className="canvas-viewport">
        <IsometricStageCanvas />
        <StageTickerOverlay />
        <StageHoverOverlay />
      </div>

      <StagePlaybackBar />
    </section>
  );
});

export default StageView;
