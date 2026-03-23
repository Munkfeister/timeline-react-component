"use client";

import TimelineRange from "../components/timeline";
import styles from "./page.module.css";
import { useState } from "react";

export default function Home() {
  const [selection, setSelection] = useState({ start: null, end: null });

  const shortAnnotationsSeconds = [
    {
      title: "Start playbook",
      status: "success",
      startDateStamp: "2026-03-23T17:00:00",
      endDateStamp: "2026-03-23T17:00:45",
    },
    {
      title: "Check hosts",
      status: "running",
      startDateStamp: "2026-03-23T17:00:45",
      endDateStamp: "2026-03-23T17:01:30",
    },
    {
      title: "Deploy config",
      status: "pending",
      startDateStamp: "2026-03-23T17:01:30",
      endDateStamp: "2026-03-23T17:03:15",
    },
    {
      title: "Verify deployment",
      status: "failed",
      startDateStamp: "2026-03-23T17:03:15",
      endDateStamp: "2026-03-23T17:05:00",
    },
  ];

  const shortAnnotations = [
    {
      title: "Initialize playbook",
      status: "success",
      startDateStamp: "2026-03-23T17:00:00",
      endDateStamp: "2026-03-23T17:01:00",
    },
    {
      title: "Check hosts availability",
      status: "running",
      startDateStamp: "2026-03-23T17:01:00",
      endDateStamp: "2026-03-23T17:02:30",
    },
    {
      title: "Deploy configuration",
      status: "pending",
      startDateStamp: "2026-03-23T17:02:30",
      endDateStamp: "2026-03-23T17:04:00",
    },
    {
      title: "Verify deployment",
      status: "failed",
      startDateStamp: "2026-03-23T17:04:00",
      endDateStamp: "2026-03-23T17:05:00",
    },
  ];

  const testAnnotations = [
    {
      title: "Update packages",
      status: "success",
      startDateStamp: "2026-03-23T00:00:00",
      endDateStamp: "2026-03-23T02:15:00",
    },
    {
      title: "Backup configs",
      status: "success",
      startDateStamp: "2026-03-23T02:15:00",
      endDateStamp: "2026-03-23T05:00:00",
    },
    {
      title: "Deploy roles",
      status: "running",
      startDateStamp: "2026-03-23T05:00:00",
      endDateStamp: "2026-03-23T08:30:00",
    },
    {
      title: "Restart services",
      status: "failed",
      startDateStamp: "2026-03-23T08:30:00",
      endDateStamp: "2026-03-23T11:00:00",
    },
    {
      title: "Verify hosts",
      status: "skipped",
      startDateStamp: "2026-03-23T11:00:00",
      endDateStamp: "2026-03-23T13:45:00",
    },
    {
      title: "Cleanup",
      status: "success",
      startDateStamp: "2026-03-23T13:45:00",
      endDateStamp: "2026-03-23T16:30:00",
    },
    {
      title: "Final checks",
      status: "running",
      startDateStamp: "2026-03-23T16:30:00",
      endDateStamp: "2026-03-23T19:00:00",
    },
    {
      title: "Documentation",
      status: "pending",
      startDateStamp: "2026-03-23T19:00:00",
      endDateStamp: "2026-03-23T21:30:00",
    },
    {
      title: "Notification",
      status: "success",
      startDateStamp: "2026-03-23T21:30:00",
      endDateStamp: "2026-03-23T23:59:59",
    },
  ];

  return (
    <div className={styles.page} style={{ padding: "10px"}}>
      <TimelineRange annotations={testAnnotations} onChange={(range) => setSelection(range)} />
      <TimelineRange annotations={shortAnnotations} onChange={(range) => setSelection(range)} />  
      <TimelineRange annotations={shortAnnotationsSeconds} onChange={(range) => setSelection(range)} />    
      <div>
        Start: {selection.start?.toLocaleString()} | End: {selection.end?.toLocaleString()}
      </div>
    </div>
  );
}
