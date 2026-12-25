/**
 * High-DPI Canvas Charts (TypeScript ES Module)
 */
import { CurrencyCode, DayResult, formatAmount, formatClock, formatCompactAmount } from "./simulation";

function setupCanvas(canvas: HTMLCanvasElement) {
  const parent = canvas.parentElement;
  if (!parent) return null;
  const rect = parent.getBoundingClientRect();
  const w = Math.max(220, rect.width);
  const h = Math.max(160, rect.height);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

export class OccupancyChart {
  private canvas: HTMLCanvasElement;
  private onScrub: (minutes: number) => void;
  private day: DayResult | null = null;
  private simTime = 0;
  private pad = { top: 18, right: 16, bottom: 26, left: 38 };
  private dragging = false;

  private onDown: (e: PointerEvent) => void;
  private onMove: (e: PointerEvent) => void;
  private onUp: () => void;

  constructor(canvas: HTMLCanvasElement, onScrub: (minutes: number) => void) {
    this.canvas = canvas;
    this.onScrub = onScrub;

    const handlePointer = (e: PointerEvent) => {
      if (!this.day) return;
      const rect = this.canvas.getBoundingClientRect();
      const plotW = Math.max(1, rect.width - this.pad.left - this.pad.right);
      const frac = Math.max(0, Math.min(1, (e.clientX - rect.left - this.pad.left) / plotW));
      this.onScrub(frac * this.day.opsMinutes);
    };

    this.onDown = (e: PointerEvent) => {
      this.dragging = true;
      this.canvas.setPointerCapture(e.pointerId);
      handlePointer(e);
    };
    this.onMove = (e: PointerEvent) => {
      if (this.dragging) handlePointer(e);
    };
    this.onUp = () => {
      this.dragging = false;
    };

    this.canvas.addEventListener("pointerdown", this.onDown);
    this.canvas.addEventListener("pointermove", this.onMove);
    this.canvas.addEventListener("pointerup", this.onUp);
  }

  destroy() {
    this.canvas.removeEventListener("pointerdown", this.onDown);
    this.canvas.removeEventListener("pointermove", this.onMove);
    this.canvas.removeEventListener("pointerup", this.onUp);
  }

  setDay(day: DayResult | null) {
    this.day = day;
    this.render();
  }

  setSimTime(minutes: number) {
    this.simTime = minutes;
    this.render();
  }

  render() {
    const setup = setupCanvas(this.canvas);
    if (!setup) return;
    const { ctx, w, h } = setup;
    ctx.clearRect(0, 0, w, h);
    if (!this.day) return;

    const { top, right, bottom, left } = this.pad;
    const plotW = w - left - right;
    const plotH = h - top - bottom;
    const cap = Math.max(1, this.day.capacity);
    const totalMins = Math.max(1, this.day.opsMinutes);
    const timeline = this.day.capacityTimeline;

    ctx.strokeStyle = "rgba(130, 122, 114, 0.14)";
    ctx.lineWidth = 1;
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = "#7D756D";
    ctx.textAlign = "right";

    for (let step = 0; step <= 4; step++) {
      const frac = step / 4;
      const y = top + plotH * (1 - frac);
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(left + plotW, y);
      ctx.stroke();
      ctx.fillText(String(Math.round(cap * frac)), left - 7, y + 3.5);
    }

    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(217, 119, 87, 0.45)";
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left + plotW, top);
    ctx.stroke();
    ctx.restore();

    const blockedTimeline = this.day.blockedSeatsTimeline || null;
    const stepMins = Math.max(1, Math.floor(totalMins / 180));
    const pts: { x: number; y: number; yClaimed: number; m: number }[] = [];
    for (let m = 0; m <= totalMins; m += stepMins) {
      const occ = Math.max(0, Math.min(cap, cap - timeline[m]));
      const blk = blockedTimeline ? Math.max(0, blockedTimeline[m] || 0) : 0;
      const claimed = Math.min(cap, occ + blk);
      pts.push({
        x: left + (m / totalMins) * plotW,
        y: top + plotH * (1 - occ / cap),
        yClaimed: top + plotH * (1 - claimed / cap),
        m,
      });
    }
    if (pts[pts.length - 1]?.m !== totalMins) {
      const occ = Math.max(0, Math.min(cap, cap - timeline[totalMins]));
      const blk = blockedTimeline ? Math.max(0, blockedTimeline[totalMins] || 0) : 0;
      const claimed = Math.min(cap, occ + blk);
      pts.push({
        x: left + plotW,
        y: top + plotH * (1 - occ / cap),
        yClaimed: top + plotH * (1 - claimed / cap),
        m: totalMins,
      });
    }

    if (this.day.seatingMode === "tables" && blockedTimeline) {
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.yClaimed);
        else ctx.lineTo(pt.x, pt.yClaimed);
      });
      for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.fillStyle = "rgba(217, 164, 91, 0.28)";
      ctx.fill();

      ctx.beginPath();
      pts.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.yClaimed);
        else ctx.lineTo(pt.x, pt.yClaimed);
      });
      ctx.strokeStyle = "rgba(217, 164, 91, 0.72)";
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    const grad = ctx.createLinearGradient(0, top, 0, top + plotH);
    grad.addColorStop(0, "rgba(91, 138, 138, 0.34)");
    grad.addColorStop(1, "rgba(91, 138, 138, 0.03)");
    ctx.beginPath();
    ctx.moveTo(left, top + plotH);
    for (const pt of pts) ctx.lineTo(pt.x, pt.y);
    ctx.lineTo(left + plotW, top + plotH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    pts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.strokeStyle = "#5B8A8A";
    ctx.lineWidth = 2;
    ctx.stroke();

    if (this.day.rejectedArrivals) {
      ctx.fillStyle = "#D97757";
      for (const rej of this.day.rejectedArrivals) {
        const rx = left + (rej.time / totalMins) * plotW;
        ctx.beginPath();
        ctx.arc(rx, top + 2, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#7D756D";
    const totalHours = Math.max(1, Math.round(totalMins / 60));
    const hourStep = totalHours > 10 ? 3 : 2;
    for (let hr = 0; hr <= totalHours; hr += hourStep) {
      const x = left + ((hr * 60) / totalMins) * plotW;
      ctx.fillText(formatClock(hr * 60), x, h - 7);
    }

    const curM = Math.max(0, Math.min(totalMins, this.simTime));
    const px = left + (curM / totalMins) * plotW;
    const curOcc = Math.max(0, Math.min(cap, cap - timeline[Math.floor(curM)]));
    const py = top + plotH * (1 - curOcc / cap);

    ctx.strokeStyle = "#D97757";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px, top - 3);
    ctx.lineTo(px, top + plotH);
    ctx.stroke();

    ctx.fillStyle = "#FAF7F3";
    ctx.strokeStyle = "#D97757";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

export class DailySalesChart {
  private canvas: HTMLCanvasElement;
  private onSelectDay: (dayIdx: number) => void;
  private days: DayResult[] = [];
  private selectedIndex = 0;
  private hoveredIndex = -1;
  private currency: CurrencyCode = "INR";
  private barRects: { x: number; y: number; w: number; h: number }[] = [];
  private pad = { top: 22, right: 16, bottom: 26, left: 54 };

  private onMove: (e: MouseEvent) => void;
  private onLeave: () => void;
  private onClick: () => void;

  constructor(canvas: HTMLCanvasElement, onSelectDay: (dayIdx: number) => void) {
    this.canvas = canvas;
    this.onSelectDay = onSelectDay;

    this.onMove = (e: MouseEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let hit = -1;
      for (let i = 0; i < this.barRects.length; i++) {
        const b = this.barRects[i];
        if (mx >= b.x - 2 && mx <= b.x + b.w + 2 && my >= this.pad.top && my <= rect.height - this.pad.bottom) {
          hit = i;
          break;
        }
      }
      if (hit !== this.hoveredIndex) {
        this.hoveredIndex = hit;
        this.canvas.style.cursor = hit >= 0 ? "pointer" : "default";
        this.render();
      }
    };
    this.onLeave = () => {
      if (this.hoveredIndex !== -1) {
        this.hoveredIndex = -1;
        this.canvas.style.cursor = "default";
        this.render();
      }
    };
    this.onClick = () => {
      if (this.hoveredIndex >= 0) this.onSelectDay(this.hoveredIndex);
    };

    this.canvas.addEventListener("mousemove", this.onMove);
    this.canvas.addEventListener("mouseleave", this.onLeave);
    this.canvas.addEventListener("click", this.onClick);
  }

  destroy() {
    this.canvas.removeEventListener("mousemove", this.onMove);
    this.canvas.removeEventListener("mouseleave", this.onLeave);
    this.canvas.removeEventListener("click", this.onClick);
  }

  setData(days: DayResult[], selectedIndex: number, currency: CurrencyCode) {
    this.days = days || [];
    this.selectedIndex = selectedIndex;
    this.currency = currency;
    this.render();
  }

  render() {
    const setup = setupCanvas(this.canvas);
    if (!setup) return;
    const { ctx, w, h } = setup;
    ctx.clearRect(0, 0, w, h);
    if (!this.days.length) return;

    const { top, right, bottom, left } = this.pad;
    const plotW = w - left - right;
    const plotH = h - top - bottom;

    const maxVal = Math.max(1000, ...this.days.map((d) => d.projected_sales)) * 1.1;
    const avgVal = this.days.reduce((s, d) => s + d.projected_sales, 0) / this.days.length;

    ctx.strokeStyle = "rgba(130, 122, 114, 0.14)";
    ctx.lineWidth = 1;
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = "#7D756D";
    ctx.textAlign = "right";

    for (let step = 0; step <= 3; step++) {
      const frac = step / 3;
      const y = top + plotH * (1 - frac);
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(left + plotW, y);
      ctx.stroke();
      ctx.fillText(formatCompactAmount(maxVal * frac, this.currency), left - 7, y + 3.5);
    }

    this.barRects = [];
    const count = this.days.length;
    const slotW = plotW / count;
    const barW = Math.max(4, Math.min(24, slotW * 0.66));

    for (let i = 0; i < count; i++) {
      const d = this.days[i];
      const barH = Math.max(2, (d.projected_sales / maxVal) * plotH);
      const x = left + i * slotW + (slotW - barW) / 2;
      const y = top + plotH - barH;
      this.barRects.push({ x, y, w: barW, h: barH });

      const isSel = i === this.selectedIndex;
      const isHov = i === this.hoveredIndex;
      ctx.fillStyle = isSel ? "#D97757" : isHov ? "#6C9999" : "#9BB5BD";
      ctx.beginPath();
      ctx.roundRect(x, y, barW, barH, [3, 3, 0, 0]);
      ctx.fill();

      const labelEvery = count > 30 ? 5 : count > 15 ? 3 : 1;
      if (i === 0 || (i + 1) % labelEvery === 0 || i === count - 1) {
        ctx.fillStyle = isSel ? "#B55538" : "#7D756D";
        ctx.textAlign = "center";
        ctx.fillText(`D${d.dayNumber}`, x + barW / 2, h - 7);
      }
    }

    const avgY = top + plotH * (1 - avgVal / maxVal);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(62, 72, 86, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(left, avgY);
    ctx.lineTo(left + plotW, avgY);
    ctx.stroke();
    ctx.restore();

    const focusIdx = this.hoveredIndex >= 0 ? this.hoveredIndex : this.selectedIndex;
    if (focusIdx >= 0 && this.days[focusIdx]) {
      const fd = this.days[focusIdx];
      ctx.textAlign = "right";
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = "#2E3742";
      ctx.fillText(
        `Day ${fd.dayNumber}: ${formatAmount(fd.projected_sales, this.currency)}  ·  Avg: ${formatAmount(
          avgVal,
          this.currency
        )}`,
        w - right,
        13
      );
    }
  }
}
