"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface ParamInfoTooltipProps {
  label: string;
  description: string;
  impact: string;
}

interface TooltipCoords {
  top: number;
  left: number;
  arrowLeft: number;
  placement: "top" | "bottom";
}

const TOOLTIP_WIDTH = 264;
const VIEWPORT_MARGIN = 12;
const FLIP_THRESHOLD = 165;

export default function ParamInfoTooltip({ label, description, impact }: ParamInfoTooltipProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const tooltipId = useId();

  const isOpen = isHovered || isFocused;

  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = useCallback(() => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setIsHovered(false);
      setIsFocused(false);
      return;
    }

    const viewportW = window.innerWidth;
    const effectiveWidth = Math.min(TOOLTIP_WIDTH, viewportW - VIEWPORT_MARGIN * 2);
    const centerX = rect.left + rect.width / 2;
    const left = Math.min(
      Math.max(centerX - effectiveWidth / 2, VIEWPORT_MARGIN),
      viewportW - effectiveWidth - VIEWPORT_MARGIN
    );
    const arrowLeft = Math.min(Math.max(centerX - left, 14), effectiveWidth - 14);
    const placement: "top" | "bottom" = rect.top < FLIP_THRESHOLD ? "bottom" : "top";
    const top = placement === "top" ? rect.top - 9 : rect.bottom + 9;

    setCoords({ top, left, arrowLeft, placement });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleScrollOrResize = () => {
      const el = btnRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight || rect.width === 0) {
        setIsHovered(false);
        setIsFocused(false);
        return;
      }
      updatePosition();
    };

    window.addEventListener("scroll", handleScrollOrResize, { passive: true, capture: true });
    window.addEventListener("resize", handleScrollOrResize, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, { capture: true });
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isOpen, updatePosition]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className="info-icon-btn"
        aria-label={`Info about ${label}`}
        aria-expanded={isOpen}
        aria-describedby={isOpen ? tooltipId : undefined}
        onMouseEnter={() => {
          updatePosition();
          setIsHovered(true);
        }}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => {
          updatePosition();
          setIsFocused(true);
        }}
        onBlur={() => {
          setIsFocused(false);
          setIsHovered(false);
        }}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          btnRef.current?.focus();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            setIsHovered(false);
            setIsFocused(false);
            btnRef.current?.blur();
          }
        }}
      >
        <svg
          width="13"
          height="13"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="8" cy="8" r="6.75" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="8" cy="5.1" r="0.85" fill="currentColor" />
          <path d="M8 7.3v4.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </button>

      {mounted &&
        isOpen &&
        coords &&
        createPortal(
          <div
            id={tooltipId}
            role="tooltip"
            className={`param-tooltip param-tooltip-${coords.placement}`}
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
            }}
          >
            <span
              className="param-tooltip-arrow"
              style={{ left: `${coords.arrowLeft}px` }}
              aria-hidden="true"
            />
            <div className="param-tooltip-title">{label}</div>
            <p className="param-tooltip-desc">{description}</p>
            <p className="param-tooltip-impact">
              <span>What changes:</span> {impact}
            </p>
          </div>,
          document.body
        )}
    </>
  );
}
