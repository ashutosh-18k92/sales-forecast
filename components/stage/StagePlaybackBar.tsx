"use client";

import { memo } from "react";
import ActionButton from "@/components/ui/ActionButton";
import { useStagePlaybackModel } from "./useStageModel";

const StagePlaybackBar = memo(function StagePlaybackBar() {
  const { data, scrub, togglePlay, prevDay, nextDay, changeSpeed, toggleTourMonth } =
    useStagePlaybackModel();

  if (!data) return null;

  return (
    <div className="playback-bar">
      <div className="playback-buttons">
        <button
          type="button"
          className="icon-btn"
          title="Previous day"
          aria-label="Previous day"
          onClick={prevDay}
        >
          ‹
        </button>
        <button
          type="button"
          className="icon-btn icon-btn-play"
          title="Play or pause simulation"
          aria-label="Play or pause"
          onClick={togglePlay}
        >
          {data.playing ? "❚❚" : "▶"}
        </button>
        <button
          type="button"
          className="icon-btn"
          title="Next day"
          aria-label="Next day"
          onClick={nextDay}
        >
          ›
        </button>
      </div>

      <div className="scrubber-wrap">
        <input
          type="range"
          className="scrubber"
          min={0}
          max={data.opsMinutes}
          step={0.5}
          value={data.scrubberValue}
          aria-label="Simulation timeline scrubber"
          onChange={(e) => scrub(Number(e.target.value))}
        />
        <div className="scrubber-meta">
          <span>{data.currentMinuteLabel}</span>
          <span>{data.rhythmLabel}</span>
          <span>{data.maxMinuteLabel}</span>
        </div>
      </div>

      <div className="speed-controls" role="group" aria-label="Simulation playback speed">
        {data.speedOptions.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className={`speed-btn${data.speed === opt.value ? " active" : ""}`}
            onClick={() => changeSpeed(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <ActionButton data={data.tourMonthButton} onClick={toggleTourMonth} />
    </div>
  );
});

export default StagePlaybackBar;
