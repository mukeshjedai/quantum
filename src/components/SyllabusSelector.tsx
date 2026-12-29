"use client";

import { useEffect, useState } from "react";
import styles from "./SyllabusSelector.module.css";

const STORAGE_KEY = "openwiki-syllabuses-v1";
const DEFAULTS = ["Physics", "AI"];
export const SYLLABUS_CHANGE_EVENT = "openwiki-syllabus-change";
export const SYLLABUS_SESSION_KEY = "openwiki-syllabus:current";

export function matchesSyllabus(syllabus: string, values: Array<string | undefined | null>) {
  const haystack = values.filter(Boolean).join(" ").toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const terms = syllabus.trim().toLocaleLowerCase() === "ai"
    ? ["ai", "artificial intelligence", "machine learning", "deep learning", "neural network", "llm"]
    : syllabus.trim().toLocaleLowerCase() === "physics"
      ? ["physics", "mechanics", "thermodynamics", "electromagnetism", "optics", "quantum", "wave", "motion", "force", "energy"]
      : [syllabus.trim().toLocaleLowerCase()];
  return terms.some((term) => {
    const normalized = term.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    return normalized && ` ${haystack} `.includes(` ${normalized} `);
  });
}

function readOptions(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return [...new Set([...DEFAULTS, ...(Array.isArray(saved) ? saved.filter((x): x is string => typeof x === "string") : [])])];
  } catch {
    return DEFAULTS;
  }
}

export default function SyllabusSelector() {
  const [options, setOptions] = useState<string[]>(DEFAULTS);
  const [selected, setSelected] = useState("Physics");
  const [website, setWebsite] = useState("");

  useEffect(() => {
    const currentOptions = readOptions();
    let currentWebsite = "";
    try { currentWebsite = new URL(window.location.href).hostname; } catch {}
    setWebsite(currentWebsite);
    setOptions(currentOptions);
    const stored = currentWebsite ? sessionStorage.getItem(`openwiki-syllabus:${currentWebsite}`) : null;
    const current = stored && currentOptions.includes(stored) ? stored : "Physics";
    setSelected(current);
    sessionStorage.setItem(SYLLABUS_SESSION_KEY, current);
  }, []);

  function choose(value: string) {
    setSelected(value);
    if (website) sessionStorage.setItem(`openwiki-syllabus:${website}`, value);
    sessionStorage.setItem(SYLLABUS_SESSION_KEY, value);
    window.dispatchEvent(new CustomEvent("openwiki-syllabus-change", { detail: { syllabus: value, website } }));
  }

  function create() {
    const name = window.prompt("Name this syllabus");
    const clean = name?.trim().slice(0, 80);
    if (!clean) return;
    const next = [...new Set([...options, clean])];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setOptions(next);
    choose(clean);
  }

  return (
    <div className={styles.selector} title={website ? `Syllabus for this session on ${website}` : "Syllabus for this session"}>
      <label htmlFor="openwiki-syllabus">Syllabus</label>
      <select id="openwiki-syllabus" value={selected} onChange={(event) => choose(event.target.value)}>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
      <button type="button" onClick={create} aria-label="Create syllabus" title="Create syllabus">＋</button>
    </div>
  );
}
