import map from "@/data/sample/map.json";
import en from "@/data/sample/day.en.json";
import { toEn } from "@/lib/data/sampleDay";
import type { Lang } from "@/lib/lang";
import type { DayMapData } from "@/lib/domain/daymap";

/** Real streets (© OpenStreetMap contributors), fictional routes. */
export const SAMPLE_MAP = map as unknown as DayMapData;

const SAMPLE_MAP_EN: DayMapData = {
  ...SAMPLE_MAP,
  places: SAMPLE_MAP.places.map((p) => ({ ...p, name: toEn(en.places, p.name) })),
  station: { ...SAMPLE_MAP.station, name: toEn(en.places, SAMPLE_MAP.station.name) },
};
export const sampleMap = (lang: Lang) => (lang === "ko" ? SAMPLE_MAP : SAMPLE_MAP_EN);
