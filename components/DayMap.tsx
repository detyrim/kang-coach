"use client";

import { memo, useEffect, useState } from "react";
import { SAMPLE_MAP, sampleMap } from "@/lib/data/sampleMap";
import { say, type Lang } from "@/lib/lang";
import { modeName, toMin, toTime, type DayLog, type MoveMode } from "@/lib/domain/daylog";
import { positionAt, segmentAt, trackAt, trailAt, type Point } from "@/lib/domain/daymap";

const START = toMin("08:20");
const END = toMin("21:30");
const line = (pts: Point[]) => pts.map((p) => p.join(",")).join(" ");

const Base = memo(function Base() {
  return (
    <g className="base">
      {["parks", "campus", "water", "buildings"].map((k) => (
        <path key={k} className={k} d={SAMPLE_MAP.layers[k]} />
      ))}
      {["minor", "streets", "major", "rail"].map((k) => (
        <path key={k} className={k} d={SAMPLE_MAP.layers[k]} />
      ))}
    </g>
  );
});

export default function DayMap({ day, lang }: { day: DayLog; lang: Lang }) {
  const t = say(lang);
  const MAP = sampleMap(lang);
  const [minute, setMinute] = useState(END);
  const [playing, setPlaying] = useState(false);

  // Plays once on opening, unless the visitor asked for less motion.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => {
      setMinute(START);
      setPlaying(true);
    }, 600);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const sec = Math.min(0.1, (now - last) / 1000);
      last = now;
      // Slow while moving, fast while staying.
      setMinute((m) => Math.min(END, m + sec * (trackAt(MAP, m) ? 11 : 110)));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, MAP]);

  const running = playing && minute < END;
  const here = positionAt(day, MAP, minute);
  const seg = segmentAt(day, minute);
  const track = trackAt(MAP, minute);
  const note = day.memos.filter((m) => toMin(m.time) <= minute && minute - toMin(m.time) < 30).at(-1);
  const by = track?.by ?? (seg.kind === "move" ? seg.mode : null);
  const what =
    by === "running"
      ? t("Running", "러닝")
      : by
        ? t(modeName(by as MoveMode, "en"), `${modeName(by as MoveMode)}로 이동`)
        : seg.kind === "stay"
          ? seg.place
          : t("No location data", "위치 기록 없음");

  function toggle() {
    if (running) return setPlaying(false);
    if (minute >= END) setMinute(START);
    setPlaying(true);
  }

  return (
    <section className="daymap" aria-label={t("Day map", "하루 지도")}>
      <div className="view">
      <svg viewBox={`0 0 ${MAP.width} ${MAP.height}`} role="img" aria-label={t("Route of a made-up day", "지어낸 하루의 이동 경로")}>
        <Base />
        {MAP.tracks.map((x) => (
          <polyline key={x.from} className="route" points={line(x.pts)} />
        ))}
        {trailAt(MAP, minute).map((pts, i) => (
          <polyline key={i} className="trail" points={line(pts)} />
        ))}
        <g className="place">
          <circle cx={MAP.station.at[0]} cy={MAP.station.at[1]} r="8" />
          <text x={MAP.station.at[0]} y={MAP.station.at[1] + 44}>{MAP.station.name}</text>
        </g>
        {MAP.places.map((p) => (
          <g key={p.name} className="place">
            <circle cx={p.at[0]} cy={p.at[1]} r="11" />
            <text x={p.at[0]} y={p.at[1] + (p.name === "도서관" || p.name === "Library" ? 46 : -26)}>{p.name}</text>
          </g>
        ))}
        {here && (
          <g className="me" transform={`translate(${here[0]} ${here[1]})`}>
            <circle className="pulse" r="18" />
            <circle className="dot" r="15" />
          </g>
        )}
      </svg>
      <div className="now">
        <b>{toTime(Math.floor(minute))}</b>
        <span>{what}</span>
        {!here && seg.kind !== "gap" && <small>{t("Off the map", "지도 밖")}</small>}
      </div>
      {note && <p className="note">{note.text}</p>}
      </div>
      <div className="controls">
        <button type="button" onClick={toggle}>{running ? t("Pause", "멈춤") : t("Play the day", "하루 재생")}</button>
        <input
          type="range"
          min={START}
          max={END}
          value={Math.floor(minute)}
          aria-label={t("Time", "시각")}
          aria-valuetext={toTime(Math.floor(minute))}
          onChange={(e) => {
            setPlaying(false);
            setMinute(Number(e.target.value));
          }}
        />
      </div>
      <p className="credit">
        {t("Route is made up · Map", "이동은 지어낸 값 · 지도")}{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
          © OpenStreetMap contributors
        </a>
      </p>
    </section>
  );
}
