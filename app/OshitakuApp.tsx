"use client";

import { useEffect, useRef, useState } from "react";

type TabKey = "morning" | "night";
// group：そのタブの中の何番目の時間帯（GROUPS の並び）に入るか。省略時は 0
type Item = { id: string; emoji: string; label: string; group?: number };
type Items = Record<TabKey, Item[]>;
type Done = { day: string; morning: string[]; night: string[] };
// 時間帯。start/end は「時」。title が空なら見出しを出さない（1列だけの表示）
type Group = { title: string; start?: number; end?: number };

// v2：夜を「19〜20時」「20〜21時」の2列に分けたときにキーを変えた（v1 の保存内容は使わない）
const ITEMS_KEY = "oshitaku:items:v2";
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
    { id: "n1", emoji: "💧", label: "水とう", group: 0 },
    { id: "n2", emoji: "📖", label: "音どく", group: 0 },
    { id: "n3", emoji: "🎹", label: "ピアノ", group: 0 },
    { id: "n4", emoji: "📒", label: "連らくちょう", group: 0 },
    { id: "n5", emoji: "✏️", label: "えんぴつけずり", group: 0 },
    { id: "n6", emoji: "🗓️", label: "時間わりチェック", group: 0 },
    { id: "n7", emoji: "🍚", label: "ごはん", group: 0 },
    { id: "n8", emoji: "💊", label: "おくすり", group: 0 },
    { id: "n9", emoji: "🪥", label: "はみがき", group: 1 },
    { id: "n10", emoji: "🛁", label: "おふろ", group: 1 },
    { id: "n11", emoji: "💨", label: "ドライヤー", group: 1 },
  ],
};

// 夜は2つの時間帯を左右に並べる（縦割り）。時間を変えるときはここを直す
const GROUPS: Record<TabKey, Group[]> = {
  morning: [{ title: "" }],
  night: [
    { title: "19:00〜20:00", start: 19, end: 20 },
    { title: "20:00〜21:00", start: 20, end: 21 },
  ],
};

const groupOf = (item: Item) => item.group ?? 0;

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

  const groups = GROUPS[tab];
  // 列の中のカードの並び：4こ以上なら2列、それ以外は1列
  const colsOf = (g: number) => (list.filter((i) => groupOf(i) === g).length >= 4 ? 2 : 1);
  const isNow = (grp: Group) => {
    if (grp.start === undefined || grp.end === undefined) return false;
    const h = new Date().getHours();
    return h >= grp.start && h < grp.end;
  };

  // いま開いているタブ（あさ／よる）の「できた！」だけを消す
  const resetTab = () => {
    const base = done.day === today() ? done : freshDone();
    setDone({ ...base, [tab]: [] });
  };

  const renderCard = (item: Item) => {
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
  };

  const toggle = (id: string) => {
    const base = done.day === today() ? done : freshDone();
    const cur = base[tab];
    const wasDone = cur.includes(id);
    const next = wasDone ? cur.filter((x) => x !== id) : [...cur, id];
    // 続けて素早く押されても取りこぼさないよう、最新の状態に対して足し引きする
    setDone((prev) => {
      const b = prev.day === today() ? prev : freshDone();
      const c = b[tab];
      return { ...b, [tab]: c.includes(id) ? c.filter((x) => x !== id) : [...c, id] };
    });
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

      {groups.length > 1 ? (
        // 時間帯ごとに左右へ縦割り。項目の多い列ほど広くする
        <section
          className="columns"
          style={{
            gridTemplateColumns: groups
              .map((_, g) => `${Math.max(1, Math.min(2, colsOf(g)))}fr`)
              .join(" "),
          }}
        >
          {groups.map((grp, g) => {
            const now = isNow(grp);
            return (
              <div key={g} className={`col ${now ? "now" : ""}`}>
                <h3 className="col-head">
                  {grp.title}
                  {now && <span className="now-badge">いま</span>}
                </h3>
                <div
                  className="col-grid"
                  style={{ gridTemplateColumns: `repeat(${colsOf(g)}, 1fr)` }}
                >
                  {list.filter((i) => groupOf(i) === g).map(renderCard)}
                </div>
              </div>
            );
          })}
        </section>
      ) : (
        <section className="grid">
          {list.map(renderCard)}
          {list.length === 0 && (
            <p className="empty">⚙️ を ながおしして、おしたくを ついかしてね</p>
          )}
        </section>
      )}

      <div className="reset-row">
        <button
          className="reset-btn"
          onClick={() => {
            if (confirm(`${tab === "morning" ? "あさ" : "よる"}の「できた！」を ぜんぶ もとに もどしますか？`))
              resetTab();
          }}
        >
          🔄 リセット
        </button>
      </div>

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

  const groups = GROUPS[tab];

  // 同じ時間帯の中で、ひとつ上（下）の項目と入れ替える
  const move = (id: string, dir: -1 | 1) =>
    update((l) => {
      const i = l.findIndex((x) => x.id === id);
      const g = groupOf(l[i]);
      let j = i + dir;
      while (j >= 0 && j < l.length && groupOf(l[j]) !== g) j += dir;
      if (j < 0 || j >= l.length) return l;
      const c = [...l];
      [c[i], c[j]] = [c[j], c[i]];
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

        {groups.map((grp, g) => {
          const rows = list.filter((i) => groupOf(i) === g);
          return (
            <div key={g} className="edit-group">
              {grp.title && <h3 className="edit-group-head">{grp.title}</h3>}
              <ul className="edit-list">
                {rows.map((item, idx) => (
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
                    <button onClick={() => move(item.id, -1)} disabled={idx === 0} aria-label="うえへ">
                      ▲
                    </button>
                    <button
                      onClick={() => move(item.id, 1)}
                      disabled={idx === rows.length - 1}
                      aria-label="したへ"
                    >
                      ▼
                    </button>
                    {groups.length > 1 && (
                      <button
                        onClick={() => edit(item.id, { group: (g + 1) % groups.length })}
                        aria-label="となりの時間へうつす"
                      >
                        ⇄
                      </button>
                    )}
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
                  update((l) => [...l, { id: newId(), emoji: "⭐", label: "あたらしいおしたく", group: g }])
                }
              >
                ＋ ついか{grp.title ? `（${grp.title}）` : ""}
              </button>
            </div>
          );
        })}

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
