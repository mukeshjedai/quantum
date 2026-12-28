"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { parseApiError } from "@/lib/api";
import { setDesktopMode } from "@/lib/desktopMode";
import { useAuth } from "@/lib/use-auth";
import styles from "./DesktopNav.module.css";
import { navigationLinks } from "./SiteNav";
import SyllabusSelector from "./SyllabusSelector";

type SyncStatus = {
  enabled?: boolean;
  mode?: string;
  local_edits?: number;
  blobs?: number;
  synced_at?: string | null;
  path?: string;
  uploaded?: string[];
  conflicts?: string[];
  failed?: string[];
};

function formatSynced(value?: string | null) {
  if (!value) return "not yet synced";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function DesktopNav() {
  const headerRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const { user, loading, signOut } = useAuth();
  const [status, setStatus] = useState<SyncStatus | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<"pull" | "push" | null>(null);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const updateHeight = () => {
      document.body.style.setProperty("--site-nav-height", `${header.getBoundingClientRect().height}px`);
    };
    const observer = new ResizeObserver(updateHeight);
    observer.observe(header);
    updateHeight();
    return () => {
      observer.disconnect();
      document.body.style.removeProperty("--site-nav-height");
    };
  }, []);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/wiki/sync/status", { cache: "no-store" });
    if (!response.ok) throw new Error(parseApiError(await response.text()));
    setStatus(await response.json());
  }, []);

  useEffect(() => {
    setDesktopMode(true);
    refresh().catch((error) => setMessage(error instanceof Error ? error.message : "Could not read local database."));
  }, [refresh]);

  async function pull() {
    setBusy("pull");
    setMessage("");
    try {
      const response = await fetch("/api/wiki/sync", { method: "POST" });
      if (!response.ok) throw new Error(parseApiError(await response.text()));
      const next = (await response.json()) as SyncStatus;
      setStatus(next);
      setMessage(`Local database refreshed from Azure (${next.blobs ?? 0} records). Pending local edits were kept.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Refresh failed");
    } finally {
      setBusy(null);
    }
  }

  async function push() {
    setBusy("push");
    setMessage("");
    try {
      const response = await fetch("/api/wiki/sync/push", { method: "POST" });
      if (!response.ok) throw new Error(parseApiError(await response.text()));
      const result = (await response.json()) as SyncStatus;
      const remaining = (result.conflicts?.length ?? 0) + (result.failed?.length ?? 0);
      await refresh().catch(() => {});
      setMessage(
        `${result.uploaded?.length ?? 0} local items uploaded online.${remaining ? ` ${remaining} items stayed local because of conflicts or failures.` : ""}`,
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setBusy(null);
    }
  }

  function exitDesktop() {
    setDesktopMode(false);
    window.location.href = pathname.startsWith("/desktop") ? "/wiki" : pathname || "/wiki";
  }

  const localFirst = status?.enabled !== false && (status?.mode === "local-first" || status?.enabled);
  const pending = status?.local_edits ?? 0;
  const signInHref = `/api/auth/google?next=${encodeURIComponent(pathname || "/desktop")}`;

  return (
    <header ref={headerRef} className={styles.nav} role="banner">
      <Link className={styles.brand} href="/desktop">
        OpenWiki
      </Link>
      <p className={styles.status} role="status">
        {status == null && !message
          ? "Checking local database…"
          : localFirst
            ? <>
                <strong>Local files database</strong>
                {` · ${pending} pending upload${pending === 1 ? "" : "s"} · last sync ${formatSynced(status?.synced_at)}`}
                {message ? ` · ${message}` : ""}
              </>
            : message || "This window is talking to Azure directly. Launch the desktop tool to edit the local files database and sync online."}
      </p>
      <div className={styles.actions}>
        <SyllabusSelector />
        <button type="button" disabled={!!busy || !localFirst} onClick={pull}>
          {busy === "pull" ? "Syncing…" : "Sync from cloud"}
        </button>
        <button type="button" className={styles.primary} disabled={!!busy || !localFirst} onClick={push}>
          {busy === "push" ? "Uploading…" : "Upload local"}
        </button>
        {!loading && user ? (
          <>
            <span className={styles.authName}>{user.name || user.email}</span>
            <button type="button" onClick={signOut}>Sign out</button>
          </>
        ) : !loading ? (
          <Link href={signInHref}>Sign in</Link>
        ) : null}
        <button type="button" onClick={exitDesktop}>Exit desktop</button>
      </div>
      <nav className={styles.links} aria-label="Main navigation">
        {navigationLinks.map((link) => {
          const active = link.match ? link.match(pathname) : pathname === link.href;
          return (
            <Link key={link.href} href={link.href} target={link.external ? "_blank" : undefined} rel={link.external ? "noopener noreferrer" : undefined} className={active ? styles.active : undefined} aria-current={active ? "page" : undefined}>
              {link.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
