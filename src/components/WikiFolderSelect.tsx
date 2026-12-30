"use client";

import { useEffect, useState } from "react";
import { SYLLABUS_CHANGE_EVENT, SYLLABUS_SESSION_KEY } from "@/components/SyllabusSelector";

export default function WikiFolderSelect({
  id = "wiki-folder",
  label = "Save to folder (optional)",
}: {
  id?: string;
  label?: string;
}) {
  const [folders, setFolders] = useState<{ id: string; label: string }[]>([]);
  const [syllabus, setSyllabus] = useState("Physics");

  useEffect(() => {
    const read = () => setSyllabus(sessionStorage.getItem(SYLLABUS_SESSION_KEY) || "Physics");
    read();
    window.addEventListener(SYLLABUS_CHANGE_EVENT, read);
    return () => window.removeEventListener(SYLLABUS_CHANGE_EVENT, read);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setFolders([]);
    fetch(`/api/wiki/folders/flat?syllabus=${encodeURIComponent(syllabus)}`, { signal: controller.signal, cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!controller.signal.aborted) setFolders(data.folders || []);
      })
      .catch((error) => {
        if (error?.name !== "AbortError") setFolders([]);
      });
    return () => controller.abort();
  }, [syllabus]);

  return (
    <div style={{ marginTop: "0.6rem" }}>
      <label htmlFor={id}>{label}</label>
      <select id={id} name="folder_id" defaultValue="">
        <option value="">— No folder —</option>
        {folders.map((f) => (
          <option key={f.id} value={f.id}>
            {f.label}
          </option>
        ))}
      </select>
    </div>
  );
}
