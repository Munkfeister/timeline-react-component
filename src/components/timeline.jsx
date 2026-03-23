"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import styles from "./timeline.module.css";

export default function TimelineRange({ annotations = [], onChange }) {
  const trackRef = useRef(null);
  const [range, setRange] = useState({ start: 0, end: 100 });
  const [hoveredTooltip, setHoveredTooltip] = useState(null);

  const activeHandle = useRef(null);
  const dragStartX = useRef(0);
  const initialRange = useRef({ start: 0, end: 0 });

  const statusColors = {
    success: "#4CAF50",
    failed: "#F44336",
    running: "#2196F3",
    skipped: "#FFC107",
    pending: "#9E9E9E",
  };

  // --- Timeline bounds inferred from annotations ---
  const { timelineStart, timelineEnd, timelineDurationMs } = useMemo(() => {
    if (!annotations.length) {
      const start = new Date();
      return { timelineStart: start, timelineEnd: new Date(start.getTime() + 60 * 1000), timelineDurationMs: 60000 };
    }
    const start = new Date(Math.min(...annotations.map(a => new Date(a.startDateStamp).getTime())));
    const end = new Date(Math.max(...annotations.map(a => new Date(a.endDateStamp).getTime())));
    return { timelineStart: start, timelineEnd: end, timelineDurationMs: end - start };
  }, [annotations]);

  const getPercent = (dateStamp) =>
    ((new Date(dateStamp) - timelineStart) / timelineDurationMs) * 100;

  const statusToRgba = (status, alpha = 1.0) => {
    const color = statusColors[status] || "#2196F3";
    if (color.startsWith("#") && color.length === 7) {
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const b = parseInt(color.slice(5, 7), 16);
      return `rgba(${r},${g},${b},${alpha})`;
    }
    return color;
  };

  // --- Initialize range to first/last annotation safely ---
  useEffect(() => {
    if (!annotations.length) return;

    const first = new Date(Math.min(...annotations.map(a => new Date(a.startDateStamp).getTime())));
    const last = new Date(Math.max(...annotations.map(a => new Date(a.endDateStamp).getTime())));

    const startPercent = ((first - timelineStart) / timelineDurationMs) * 100;
    const endPercent = ((last - timelineStart) / timelineDurationMs) * 100;

    setRange(prev => {
      if (prev.start !== startPercent || prev.end !== endPercent) {
        return { start: startPercent, end: endPercent };
      }
      return prev; // prevents re-render loop
    });
  }, [annotations, timelineStart, timelineDurationMs]);

  // --- Dragging logic ---
  useEffect(() => {
    const handleMove = (e) => {
      if (!activeHandle.current || !trackRef.current) return;
      const rect = trackRef.current.getBoundingClientRect();
      const percent = ((e.clientX - rect.left) / rect.width) * 100;

      setRange((prev) => {
        let { start, end } = prev;

        if (activeHandle.current === "move") {
          const deltaPx = e.clientX - dragStartX.current;
          const deltaPercent = (deltaPx / rect.width) * 100;
          let newStart = initialRange.current.start + deltaPercent;
          let newEnd = initialRange.current.end + deltaPercent;
          const width = initialRange.current.end - initialRange.current.start;
          if (newStart < 0) { newStart = 0; newEnd = width; }
          if (newEnd > 100) { newEnd = 100; newStart = 100 - width; }
          return { start: newStart, end: newEnd };
        }

        if (activeHandle.current === "start") start = Math.min(Math.max(0, percent), end - 1);
        if (activeHandle.current === "end") end = Math.max(Math.min(100, percent), start + 1);

        return { start, end };
      });
    };

    const handleUp = () => {
      activeHandle.current = null;
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
  }, []);

  const startDrag = (type, e) => {
    activeHandle.current = type;
    dragStartX.current = e.clientX;
    initialRange.current = range;
    document.body.style.userSelect = "none";
    document.body.style.cursor = type === "move" ? "grabbing" : "ew-resize";
  };

  // --- Notify parent ---
  const selectedStartMs = timelineStart.getTime() + (range.start / 100) * timelineDurationMs;
  const selectedEndMs = timelineStart.getTime() + (range.end / 100) * timelineDurationMs;

  useEffect(() => {
    if (!annotations.length || !onChange) return;
    onChange({ start: new Date(selectedStartMs), end: new Date(selectedEndMs) });
  }, [range, selectedStartMs, selectedEndMs, annotations, onChange]);

  // --- Duration-based markers ---
  const computeDurationMarkers = () => {
    const durationMs = timelineDurationMs;
    const targetMarkers = 10;
    const rawInterval = durationMs / targetMarkers;

    let unit, intervalMs;
    if (durationMs <= 60*1000) { unit = "s"; intervalMs = Math.ceil(rawInterval/1000)*1000; }
    else if (durationMs <= 60*60*1000) { unit = "m"; intervalMs = Math.ceil(rawInterval/(60*1000))*60*1000; }
    else if (durationMs <= 24*60*60*1000) { unit = "h"; intervalMs = Math.ceil(rawInterval/(60*60*1000))*60*60*1000; }
    else if (durationMs <= 30*24*60*60*1000) { unit = "d"; intervalMs = Math.ceil(rawInterval/(24*60*60*1000))*24*60*60*1000; }
    else if (durationMs <= 365*24*60*60*1000) { unit = "mo"; intervalMs = Math.ceil(rawInterval/(30*24*60*60*1000))*30*24*60*60*1000; }
    else { unit = "y"; intervalMs = Math.ceil(rawInterval/(365*24*60*60*1000))*365*24*60*60*1000; }

    const count = Math.ceil(durationMs / intervalMs); // number of intervals
    const markers = Array.from({length: count + 1}, (_, i) => Math.min(i * intervalMs, durationMs));

    return { markers, unit };
  };

  const { markers, unit } = computeDurationMarkers();

  // --- Tooltip hover ---
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!trackRef.current) return;
      const rect = trackRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const percentX = (mouseX / rect.width) * 100;

      const found = annotations.findIndex(a => {
        const start = getPercent(a.startDateStamp);
        const end = getPercent(a.endDateStamp);
        return percentX >= start && percentX <= end;
      });

      setHoveredTooltip(found >= 0 ? found : null);
    };

    const track = trackRef.current;
    track.addEventListener("mousemove", handleMouseMove);
    track.addEventListener("mouseleave", () => setHoveredTooltip(null));
    return () => {
      track.removeEventListener("mousemove", handleMouseMove);
      track.removeEventListener("mouseleave", () => setHoveredTooltip(null));
    };
  }, [annotations]);

  // --- Render ---
  return (
    <div className={styles.wrapper}>
      <div ref={trackRef} className={styles.track}>

        {/* Annotations */}
        {annotations.map((anno, idx) => {
          const startPercent = getPercent(anno.startDateStamp);
          const endPercent = getPercent(anno.endDateStamp);
          return (
            <div
              key={idx}
              className={styles.annotation}
              style={{
                left: `${startPercent}%`,
                width: `${endPercent - startPercent}%`,
                backgroundColor: statusToRgba(anno.status, 1.0),
                pointerEvents: "none",
                zIndex: 1
              }}
            />
          );
        })}

        {/* Selection */}
        <div
          className={styles.selection}
          style={{ left: `${range.start}%`, width: `${range.end - range.start}%` }}
          onMouseDown={(e) => startDrag("move", e)}
        />
        <div className={styles.handle} style={{ left: `${range.start}%` }} onMouseDown={(e) => startDrag("start", e)} />
        <div className={styles.handle} style={{ left: `${range.end}%` }} onMouseDown={(e) => startDrag("end", e)} />
      </div>

      {/* Tooltip */}
      {hoveredTooltip !== null && (() => {
        const anno = annotations[hoveredTooltip];
        const startPercent = getPercent(anno.startDateStamp);
        const endPercent = getPercent(anno.endDateStamp);
        const startDate = new Date(anno.startDateStamp);
        const endDate = new Date(anno.endDateStamp);
        const durationMs = endDate - startDate;
        const hours = Math.floor(durationMs / (1000*60*60));
        const minutes = Math.floor((durationMs / (1000*60)) % 60);
        const trackRect = trackRef.current?.getBoundingClientRect();
        const leftPx = trackRect ? trackRect.left + (startPercent + (endPercent-startPercent)/2)/100 * trackRect.width : 0;
        const topPx = trackRect ? trackRect.top - 40 : 0;

        return createPortal(
          <div
            className={styles.annotationTooltip}
            style={{ left: leftPx, top: topPx, transform: "translateX(-50%)" }}
          >
            {anno.title}<br/>
            Status: {anno.status}<br/>
            Start: {startDate.toLocaleString()}<br/>
            End: {endDate.toLocaleString()}<br/>
            Duration: {hours}h {minutes}m
          </div>,
          document.body
        );
      })()}

      {/* Duration markers */}
      <div className={styles.intervalMarkers}>
        {markers.map((t, idx) => {
          const percent = (t / timelineDurationMs) * 100;
          let label;
          switch(unit){
            case "s": label = `${Math.round(t/1000)}s`; break;
            case "m": label = `${Math.round(t/(60*1000))}m`; break;
            case "h": label = `${Math.round(t/(60*60*1000))}h`; break;
            case "d": label = `${Math.round(t/(24*60*60*1000))}d`; break;
            case "mo": label = `${Math.round(t/(30*24*60*60*1000))}mo`; break;
            case "y": label = `${Math.round(t/(365*24*60*60*1000))}y`; break;
            default: label = t;
          }
          return (
            <div key={idx} className={styles.markerTick} style={{ left: `${percent}%` }}>
              <span className={styles.markerLabel}>{label}</span>
            </div>
          );
        })}
      </div>

      {/* Live selection readout */}
      <div className={styles.readout}>
        <p>Start: {new Date(selectedStartMs).toLocaleString()}</p>
        <p>End: {new Date(selectedEndMs).toLocaleString()}</p>
      </div>
    </div>
  );
}