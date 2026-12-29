import { useEffect, useMemo, useState } from "react";

import type { Activity } from "@learncoreskills/activity-kit";
import { setUiTranslation } from "@learncoreskills/activity-ui";

// The site's own chrome strings, so scene buttons and labels read exactly as on the live site.
import { strings } from "../../../../app/apps/web/src/i18n/strings.js";
import { groupByTopic, type CatalogueLevel, type CatalogueSubject } from "./grouping.js";
import { loadActivity, playgroundActivities } from "./lazyDiscover.js";
import { Player } from "./Player.js";

// Catalogue files may not exist yet (spec 072 phase 4): then every activity is "Unlisted".
const catalogueFiles = import.meta.glob("../../catalogue/*.json", { eager: true, import: "default" }) as Record<string, unknown>;
const subject = Object.entries(catalogueFiles).find(([path]) => path.endsWith("/subject.json"))?.[1] as CatalogueSubject | undefined;
const levels = Object.entries(catalogueFiles)
  .filter(([path]) => !/\/(subject|unlisted|catalogue\.schema)\.json$/.test(path))
  .map(([, value]) => value as CatalogueLevel);

interface Feedback {
  checked: boolean;
  approved: boolean;
  comment: string;
  updatedAt?: string;
}

const emptyFeedback: Feedback = { checked: false, approved: false, comment: "" };

export function App() {
  const [lang, setLang] = useState<"en" | "fr">("en");
  setUiTranslation(() => ({
    lang,
    t: (key, params) => {
      const value = (strings[lang] as Record<string, unknown>)[key] ?? (strings.en as Record<string, unknown>)[key];
      if (typeof value === "function") return (value as (p: unknown) => string)(params);
      return typeof value === "string" ? value : key;
    },
  }));

  // One flat, ordered list (topic order, then folder order) so Previous/Next walk through it in turn.
  const ordered = useMemo(
    () => groupByTopic(playgroundActivities, subject, levels, lang).flatMap((g) => g.activities),
    [lang],
  );
  // `?activity=<id>` or `?activity=<number>` (1-based position in the list) opens that activity directly.
  const [selectedId, setSelectedId] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get("activity") ?? "";
    if (/^\d+$/.test(requested)) return ordered[Number(requested) - 1]?.id ?? ordered[0]?.id ?? "";
    return ordered.some((a) => a.id === requested) ? requested : (ordered[0]?.id ?? "");
  });
  const [activity, setActivity] = useState<Activity | undefined>(undefined);
  const [tier, setTier] = useState<number | "P" | undefined>(undefined);
  const [seed, setSeed] = useState(1);
  const [hideChecked, setHideChecked] = useState(false);
  const [sound, setSound] = useState(true);
  const [feedback, setFeedback] = useState<Record<string, Feedback>>({});
  const [draft, setDraft] = useState<Feedback>(emptyFeedback);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const selected = playgroundActivities.find((a) => a.id === selectedId);
  const tiers = selected?.manifest?.tiers ?? [];
  const activeTier = tier !== undefined && tiers.includes(tier) ? tier : tiers[0];
  const checkedCount = playgroundActivities.filter((a) => feedback[a.id]?.checked).length;
  const approvedCount = playgroundActivities.filter((a) => feedback[a.id]?.approved).length;
  const isVisible = (id: string) => !(hideChecked && feedback[id]?.checked);

  // Keep the address bar in step with the shown activity, as its list number (e.g. ?activity=5).
  useEffect(() => {
    const number = ordered.findIndex((a) => a.id === selectedId) + 1;
    if (number > 0) window.history.replaceState(null, "", `?activity=${number}`);
  }, [selectedId, ordered]);

  useEffect(() => {
    fetch("/__feedback")
      .then((r) => r.json())
      .then((all: Record<string, Feedback>) => setFeedback(all))
      .catch(() => setSaveState("error"));
  }, []);

  // Load only the shown activity's code, and reset the review draft to its saved feedback.
  useEffect(() => {
    let cancelled = false;
    setActivity(undefined);
    setTier(undefined);
    setDraft(feedback[selectedId] ?? emptyFeedback);
    setSaveState("idle");
    if (selected) {
      loadActivity(selected).then((loaded) => {
        if (!cancelled) setActivity(loaded);
      });
    }
    return () => {
      cancelled = true;
    };
    // The draft is reset on selection only, so typing is not overwritten when feedback saves.
  }, [selectedId]);

  // Next/Previous skip checked activities while "Hide checked" is on.
  function step(direction: 1 | -1) {
    const at = ordered.findIndex((a) => a.id === selectedId);
    for (let i = at + direction; i >= 0 && i < ordered.length; i += direction) {
      const candidate = ordered[i];
      if (candidate && isVisible(candidate.id)) {
        setSelectedId(candidate.id);
        return;
      }
    }
  }

  async function save(next: Feedback) {
    setDraft(next);
    setSaveState("saving");
    try {
      const res = await fetch(`/__feedback/${selectedId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checked: next.checked, approved: next.approved, comment: next.comment }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const saved = (await res.json()) as Feedback;
      setFeedback((all) => ({ ...all, [selectedId]: saved }));
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }

  const position = ordered.findIndex((a) => a.id === selectedId) + 1;

  return (
    <main style={{ padding: 16, fontFamily: "system-ui, sans-serif", maxWidth: 1100 }}>
      <header style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
        <button onClick={() => step(-1)} disabled={position <= 1}>
          ← Previous
        </button>
        <select aria-label="Jump to activity" value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
          {ordered.map((a) => (
            <option key={a.id} value={a.id}>
              {feedback[a.id]?.approved ? "★ " : feedback[a.id]?.checked ? "✓ " : ""}
              {a.id}
            </option>
          ))}
        </select>
        <button onClick={() => step(1)} disabled={position >= ordered.length}>
          Next →
        </button>
        <span>
          {position} / {ordered.length} · {checkedCount} checked · {approvedCount} approved
        </span>
        <label>
          <input type="checkbox" checked={hideChecked} onChange={(e) => setHideChecked(e.target.checked)} /> Hide checked
        </label>
        <label>
          Language{" "}
          <select value={lang} onChange={(e) => setLang(e.target.value as "en" | "fr")}>
            <option value="en">en</option>
            <option value="fr">fr</option>
          </select>
        </label>
      </header>

      {selected && selected.status === "invalid" && (
        <ul>
          {selected.problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      {selected && activity === undefined && selected.status === "valid" && <p>Loading {selected.id}…</p>}
      {activity && activeTier !== undefined && (
        <>
          <p>
            <label>
              Tier{" "}
              <select value={activeTier} onChange={(e) => setTier(e.target.value === "P" ? "P" : Number(e.target.value))}>
                {tiers.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>{" "}
            <label>
              Seed <input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value) || 0)} />
            </label>
          </p>
          <p>
            <button
              type="button"
              aria-pressed={sound}
              aria-label={sound ? "Mute sound" : "Turn sound on"}
              title={sound ? "Mute sound" : "Turn sound on"}
              onClick={() => setSound((on) => !on)}
              style={{ fontSize: 20, lineHeight: 1, minWidth: 44, minHeight: 44 }}
            >
              {sound ? "🔊" : "🔇"}
            </button>
          </p>
          <Player key={`${activity.id}-${activeTier}-${seed}-${lang}`} activity={activity} tier={activeTier} lang={lang} seed={seed} sound={sound} />

          <section aria-label="Feedback" style={{ marginTop: 24, maxWidth: 640 }}>
            <h2>Feedback: {activity.strings[lang].label}</h2>
            <label>
              <input type="checkbox" checked={draft.checked} onChange={(e) => save({ ...draft, checked: e.target.checked })} />{" "}
              Checked (played and reviewed)
            </label>
            <br />
            <label>
              <input type="checkbox" checked={draft.approved} onChange={(e) => save({ ...draft, approved: e.target.checked })} />{" "}
              Approved (works as I want)
            </label>
            <br />
            <textarea
              rows={5}
              style={{ width: "100%", marginTop: 8 }}
              placeholder="What works, what to change, what confuses a child…"
              value={draft.comment}
              onChange={(e) => setDraft({ ...draft, comment: e.target.value })}
            />
            <div>
              <button onClick={() => save(draft)} disabled={saveState === "saving"}>
                Save feedback
              </button>{" "}
              <span role="status">
                {saveState === "saving" && "Saving…"}
                {saveState === "saved" && "Saved"}
                {saveState === "error" && "Not saved (is the playground server running?)"}
              </span>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
