"use client";

import { useEffect, useState } from "react";
import styles from "./SyllabusSelector.module.css";

const STORAGE_KEY = "openwiki-syllabuses-v1";
const DEFAULTS = ["Physics", "AI"];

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
    setSelected(stored && currentOptions.includes(stored) ? stored : "Physics");
  }, []);

  function choose(value: string) {
    setSelected(value);
    if (website) sessionStorage.setItem(`openwiki-syllabus:${website}`, value);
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
