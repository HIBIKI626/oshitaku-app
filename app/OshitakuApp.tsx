"use client";

import { useEffect, useRef, useState } from "react";

type TabKey = "morning" | "night";
type Item = { id: string; emoji: string; label: string };
type Items = Record<TabKey, Item[]>;
type Done = { day: string; morning: string[]; night: string[] };

const ITEMS_KEY = "oshitaku:items:v1";
const DONE_KEY = "oshitaku:done:v1";
// 1日の区切り。夜ふかしで0時を過ぎても「きょう」のまま扱うため、朝4時で切り替える
const DAY_START_HOUR = 4;
// これより前の時刻に開くと「あさ」、以降は「よる」のタブを最初に開く
const NIGHT_START_HOUR = 15;
// 設定画面に入るための長押し時間（子どもの誤操作よけ。パスワードではない）
const LONG_PRESS_MS = 2000;

const DEFAULT_ITEMS: Items = {
  morning: [
    { id: "m1", emoji: "⏰", label: "おきる" },
    { id: "m2", emoji: "🫧", label: "かおをあらう" },
    { id: "m3", emoji: "👕", label: "きがえる" },
    { id: "m4", emoji: "🍚", label: "ごはん" },
    { id: "m5", emoji: "🪥", label: "はみがき" },
    { id: "m6", emoji: "🎒", label: "もちもの" },
  ],
  night: [
    { id: "n1", emoji: "🛁", label: "おふろ" },
    { id: "n2", emoji: "🩳", label: "パジャマ" },
    { id: "n3", emoji: "🪥", label: "はみがき" },
    { id: "n4", emoji: "📚", label: "あしたのじゅんび" },
    { id: "n5", emoji: "🌙", label: "ねる" },
  ],
};

const TABS: { key: TabKey; emoji: string; label: string }[] = [
  { key: "morning", emoji: "🌞", label: "あさ" },
  { key: "night", emoji: "🌙", label: "よる" },
];

function today(): string {
  const d = new Date(Date.now() - DAY_START_HOUR * 3600 * 1000);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function autoTab(): TabKey {
  const h = new Date().getHours();
  return h >= DAY_START_HOUR && h < NIGHT_START_HOUR ? "morning" : "night";
}

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function freshDone(): Done {
  return { day: today(), morning: [], night: [] };
}

function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export default function OshitakuApp() {
  // この部品はブラウザの中だけで動く（page.tsx で ssr:false 指定）ので、最初から保存データを読める
  const [tab, setTab] = useState<TabKey>(autoTab);
  const [items, setItems] = useState<Items>(() => load<Items>(ITEMS_KEY, DEFAULT_ITEMS));
  const [done, setDone] = useState<Done>(() => {
    const saved = load<Done>(DONE_KEY, freshDone());
    return saved.day === today() ? saved : freshDone();
  });
  const [settings, setSettings] = useState(false);
  const [celebrate, setCelebrate] = useState(false);

  // ホーム画面から開き直したときに、日付が変わっていればチェックをまっさらに戻し、タブも時刻に合わせる
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      const saved = load<Done>(DONE_KEY, freshDone());
      setDone(saved.day === today() ? saved : freshDone());
      setTab(autoTab());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  useEffect(() => {
    localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem(DONE_KEY, JSON.stringify(done));
  }, [done]);

  const list = items[tab];
  const doneIds = done[tab];
  const count = list.filter((i) => doneIds.includes(i.id)).length;

  const toggle = (id: string) => {
    const base = done.day === today() ? done : freshDone();
    const cur = base[tab];
    const wasDone = cur.includes(id);
    const next = wasDone ? cur.filter((x) => x !== id) : [...cur, id];
    setDone({ ...base, [tab]: next });
    if (!wasDone && list.length > 0 && list.every((i) => next.includes(i.id))) {
      setCelebrate(true);
    }
  };

  return (
    <main className={`app ${tab}`}>
      <header className="top">
        <nav className="tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              className={`tab ${tab === t.key ? "active" : ""}`}
              onClick={() => setTab(t.key)}
            >
              <span className="tab-emoji">{t.emoji}</span>
              {t.label}
            </button>
          ))}
        </nav>
        <LongPressGear onOpen={() => setSettings(true)} />
      </header>

      <section className="progress" aria-label="できたかず">
        <div className="bar">
          <div
            className="fill"
            style={{ width: list.length ? `${(count / list.length) * 100}%` : "0%" }}
          />
        </div>
        <div className="count">
          {count} / {list.length} できた
        </div>
      </section>

      <section className="grid">
        {list.map((item) => {
          const isDone = doneIds.includes(item.id);
          return (
            <button
              key={item.id}
              className={`card ${isDone ? "done" : ""}`}
              onClick={() => toggle(item.id)}
              aria-pressed={isDone}
            >
              <span className="card-emoji">{item.emoji}</span>
              <span className="card-label">{item.label}</span>
              {isDone && <span className="stamp">できた！</span>}
            </button>
          );
        })}
        {list.length === 0 && (
          <p className="empty">⚙️ を ながおしして、おしたくを ついかしてね</p>
        )}
      </section>

      {celebrate && <Celebration tab={tab} onClose={() => setCelebrate(false)} />}

      {settings && (
        <Settings
          items={items}
          setItems={setItems}
          initialTab={tab}
          onResetToday={() => setDone(freshDone())}
          onClose={() => setSettings(false)}
        />
      )}
    </main>
  );
}

function LongPressGear({ onOpen }: { onOpen: () => void }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pressing, setPressing] = useState(false);

  const start = () => {
    setPressing(true);
    timer.current = setTimeout(() => {
      setPressing(false);
      onOpen();
    }, LONG_PRESS_MS);
  };
  const cancel = () => {
    setPressing(false);
    if (timer.current) clearTimeout(timer.current);
  };

  return (
    <button
      className={`gear ${pressing ? "pressing" : ""}`}
      aria-label="せってい（ながおし）"
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
    >
      ⚙️
    </button>
  );
}

const CONFETTI_COLORS = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#c77dff", "#ff9f43"];

function Celebration({ tab, onClose }: { tab: TabKey; onClose: () => void }) {
  return (
    <div className="celebrate" onClick={onClose} role="dialog" aria-label="ぜんぶできた">
      {Array.from({ length: 40 }, (_, i) => (
        <span
          key={i}
          className="confetti"
          style={{
            left: `${(i * 37) % 100}%`,
            background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            animationDelay: `${(i % 10) * 0.12}s`,
            animationDuration: `${2.2 + (i % 5) * 0.3}s`,
          }}
        />
      ))}
      <div className="celebrate-box">
        <div className="hanamaru">💮</div>
        <div className="celebrate-title">ぜんぶ できたね！</div>
        <div className="celebrate-sub">
          {tab === "morning" ? "いってらっしゃい！" : "おやすみなさい 🌙"}
        </div>
        <button className="celebrate-btn">やったー！</button>
      </div>
    </div>
  );
}

function Settings({
  items,
  setItems,
  initialTab,
  onResetToday,
  onClose,
}: {
  items: Items;
  setItems: (fn: (prev: Items) => Items) => void;
  initialTab: TabKey;
  onResetToday: () => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabKey>(initialTab);
  const list = items[tab];

  const update = (fn: (l: Item[]) => Item[]) =>
    setItems((prev) => ({ ...prev, [tab]: fn(prev[tab]) }));

  const move = (idx: number, dir: -1 | 1) =>
    update((l) => {
      const j = idx + dir;
      if (j < 0 || j >= l.length) return l;
      const c = [...l];
      [c[idx], c[j]] = [c[j], c[idx]];
      return c;
    });

  const edit = (id: string, patch: Partial<Item>) =>
    update((l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  return (
    <div className="settings-backdrop">
      <div className="settings">
        <div className="settings-head">
          <h2>せってい（おうちのひと用）</h2>
          <button className="close" onClick={onClose}>
            とじる
          </button>
        </div>

        <div className="tabs small">
          {TABS.map((t) => (
            <button
              key={t.key}
              className={`tab ${tab === t.key ? "active" : ""}`}
              onClick={() => setTab(t.key)}
            >
              {t.emoji} {t.label}
            </button>
          ))}
        </div>

        <ul className="edit-list">
          {list.map((item, idx) => (
            <li key={item.id} className="edit-row">
              <input
                className="edit-emoji"
                value={item.emoji}
                aria-label="えもじ"
                onChange={(e) => edit(item.id, { emoji: e.target.value })}
              />
              <input
                className="edit-label"
                value={item.label}
                aria-label="なまえ"
                onChange={(e) => edit(item.id, { label: e.target.value })}
              />
              <button onClick={() => move(idx, -1)} disabled={idx === 0} aria-label="うえへ">
                ▲
              </button>
              <button
                onClick={() => move(idx, 1)}
                disabled={idx === list.length - 1}
                aria-label="したへ"
              >
                ▼
              </button>
              <button
                className="danger"
                onClick={() => {
                  if (confirm(`「${item.label}」を けしますか？`))
                    update((l) => l.filter((x) => x.id !== item.id));
                }}
              >
                けす
              </button>
            </li>
          ))}
        </ul>

        <button
          className="add"
          onClick={() =>
            update((l) => [...l, { id: newId(), emoji: "⭐", label: "あたらしいおしたく" }])
          }
        >
          ＋ ついか
        </button>

        <div className="settings-foot">
          <button
            onClick={() => {
              if (confirm("きょうの「できた！」を ぜんぶ もとに もどしますか？")) onResetToday();
            }}
          >
            きょうのチェックをリセット
          </button>
          <button
            onClick={() => {
              if (confirm("あさ・よるの項目を さいしょの形に もどしますか？"))
                setItems(() => DEFAULT_ITEMS);
            }}
          >
            項目をさいしょに戻す
          </button>
        </div>
      </div>
    </div>
  );
}
