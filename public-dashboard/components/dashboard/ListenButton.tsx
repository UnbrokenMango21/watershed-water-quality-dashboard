"use client";

import { useEffect, useRef, useState } from "react";
import { TONE_NOTE_SECONDS, toneSteps } from "./network-data";

export interface ListenSeries {
  name: string;
  points: Array<{ t: number; value: number }>;
}

type AudioCtor = typeof AudioContext;

/**
 * Plays the chart as sound: each visit is a short note and higher readings play higher. Sites play
 * one after another on the same pitch scale. Nothing plays until the reader presses the button.
 */
export function ListenButton({ series, label }: { series: ListenSeries[]; label: string }) {
  const context = useRef<AudioContext | null>(null);
  const timer = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState("");

  const stop = () => {
    if (timer.current != null) window.clearTimeout(timer.current);
    timer.current = null;
    void context.current?.close().catch(() => undefined);
    context.current = null;
    setPlaying(false);
  };
  // A different reading or set of sites ends the current playback; a hover that redraws the chart does not.
  const signature = `${label}|${series.map((s) => `${s.name}:${s.points.length}`).join(",")}`;
  useEffect(() => { setStatus(""); return stop; }, [signature]); // eslint-disable-line react-hooks/exhaustive-deps

  const AudioImpl: AudioCtor | undefined = typeof window === "undefined" ? undefined
    : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext);
  const playable = series.filter((s) => s.points.length > 0);
  if (!AudioImpl || playable.length === 0) return null;

  const play = () => {
    stop();
    const values = playable.flatMap((s) => s.points.map((p) => p.value));
    const min = Math.min(...values), max = Math.max(...values);
    const audio = new AudioImpl();
    context.current = audio;
    const master = audio.createGain();
    master.gain.value = 0.18;
    master.connect(audio.destination);
    let offset = audio.currentTime + 0.08;
    const announcements: Array<{ at: number; text: string }> = [];
    for (const s of playable) {
      const { steps, duration } = toneSteps(s.points, min, max);
      announcements.push({ at: offset - audio.currentTime, text: `Playing ${s.name}, ${s.points.length} ${s.points.length === 1 ? "reading" : "readings"}.` });
      for (const step of steps) {
        if (step.frequency == null) continue;
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = "triangle";
        osc.frequency.value = step.frequency;
        const start = offset + step.at;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(1, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + TONE_NOTE_SECONDS * 0.95);
        osc.connect(gain).connect(master);
        osc.start(start);
        osc.stop(start + TONE_NOTE_SECONDS);
      }
      offset += duration + 0.6;
    }
    const total = offset - audio.currentTime;
    setPlaying(true);
    const started = performance.now();
    const tick = () => {
      const elapsed = (performance.now() - started) / 1000;
      if (elapsed >= total) { stop(); setStatus("Finished."); return; }
      const current = [...announcements].reverse().find((a) => a.at <= elapsed);
      if (current) setStatus(current.text);
      timer.current = window.setTimeout(tick, 250);
    };
    tick();
  };

  return (
    <div className="network-listen">
      <button type="button" className="network-action" aria-pressed={playing} onClick={() => (playing ? stop() : play())}
        title={`Hear ${label}: higher readings play higher notes`}>
        {playing ? "Stop" : "Listen"}
      </button>
      <span className="sr-only" aria-live="polite">{status}</span>
    </div>
  );
}
