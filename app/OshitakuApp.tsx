"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

type TabKey = "morning" | "night";
// group：そのタブの中の何番目の時間帯（GROUPS の並び）に入るか。省略時は 0
type Item = { id: string; emoji: string; label: string; group?: number };
type Items = Record<TabKey, Item[]>;
type Done = { day: string; morning: string[]; night: string[] };
// 時間帯。start/end は「時」。title が空なら見出しを出さない（1列だけの表示）
// strip：列にせず、画面の下に横長の帯で並べる（「あったら」など、少ない項目向け）
type Group = { title: string; start?: number; end?: number; strip?: boolean };

// v2：夜を「19〜20時」「20〜21時」の2列に分けたときにキーを変えた（v1 の保存内容は使わない）
const ITEMS_KEY = "oshitaku:items:v2";
const DONE_KEY = "oshitaku:done:v1";
// あさの項目を作り直した版。保存済みの「よる」はそのまま残し、「あさ」だけ新しい初期値に1回だけ入れかえる
const MORNING_VER_KEY = "oshitaku:morningVer";
const MORNING_VER = "4";
// よるに「あったら」の列を足した版。保存済みのよるの項目は残したまま、足りない初期項目だけ1回だけ足す
const NIGHT_VER_KEY = "oshitaku:nightVer";
const NIGHT_VER = "2";
const NIGHT_V2_NEW_IDS = ["n12", "n13"];
// 1日の区切り。夜ふかしで0時を過ぎても「きょう」のまま扱うため、朝4時で切り替える
const DAY_START_HOUR = 4;
// 6時〜16時は「あさ」、16時〜翌6時は「よる」のタブにする（開いたまま時刻をまたいでも自動で切りかわる）
const MORNING_START_HOUR = 6;
const NIGHT_START_HOUR = 16;
// 開いたままでも時刻・日付の変わり目に気づけるよう、この間隔で時計を見る
const CLOCK_CHECK_MS = 30 * 1000;
// 夜のあいだ（22時〜翌6時）は画面を黒くして、まぶしさと画面の焼き付きを防ぐ。さわると少しのあいだ明るく戻る
const DIM_START_HOUR = 22;
const DIM_END_HOUR = 6;
const WAKE_MS = 60 * 1000;
// 設定画面に入るための長押し時間（子どもの誤操作よけ。パスワードではない）
const LONG_PRESS_MS = 2000;

const DEFAULT_ITEMS: Items = {
  morning: [
    { id: "m1", emoji: "⏰", label: "おきた" },
    { id: "m11", emoji: "🛏️", label: "おふとんをたたむ" },
    { id: "m2", emoji: "🚽", label: "トイレ" },
    { id: "m3", emoji: "🪥", label: "はみがき" },
    { id: "m4", emoji: "🧼", label: "顔をあらう" },
    { id: "m12", emoji: "🎀", label: "かみをむすぶ" },
    { id: "m5", emoji: "🍚", label: "ごはん" },
    { id: "m6", emoji: "🪥", label: "はみがき（ごはん後）" },
    { id: "m7", emoji: "💊", label: "おくすり" },
    { id: "m8", emoji: "👕", label: "おきがえ" },
    { id: "m9", emoji: "💧", label: "すいとうをげんかんにもっていく" },
    { id: "m10", emoji: "🎒", label: "ランドセルのじゅんび" },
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
    { id: "n12", emoji: "🧺", label: "せんたくたたみ", group: 2 },
    { id: "n13", emoji: "🎽", label: "たいそうふくを出す", group: 2 },
  ],
};

// 夜は2つの時間帯を左右に並べる（縦割り）。時間を変えるときはここを直す
const GROUPS: Record<TabKey, Group[]> = {
  morning: [{ title: "" }],
  night: [
    { title: "19:00〜20:00", start: 19, end: 20 },
    { title: "20:00〜21:00", start: 20, end: 21 },
    // 時間を決めない「ある日だけ」の項目（いまの印は付かない）。列を3つにすると文字が小さくなりすぎるので下の帯に並べる
    { title: "あったら", strip: true },
  ],
};

// 保存済みのあさの項目を v4 に直す（おうちの人が直した項目・並び順は残し、必要なところだけ変える）
function upgradeMorning(list: Item[]): Item[] {
  let next = list.map((i) =>
    i.id === "m9" && (i.label === "わすれものチェック" || i.label === "すいとう")
      ? { ...i, emoji: "💧", label: "すいとうをげんかんにもっていく" }
      : i,
  );
  // [足す項目, どの項目のあとに入れるか]
  const adds: [string, string][] = [
    ["m11", "m1"],
    ["m12", "m4"],
  ];
  adds.forEach(([id, afterId]) => {
    const item = DEFAULT_ITEMS.morning.filter((d) => d.id === id)[0];
    if (next.some((i) => i.id === id || i.label === item.label)) return;
    const at = next.findIndex((i) => i.id === afterId);
    const pos = at >= 0 ? at + 1 : next.length;
    next = [...next.slice(0, pos), item, ...next.slice(pos)];
  });
  return next;
}

// 季節の背景。start は始まる日（月×100＋日）で、次の季節が始まる前日まで続く。1年中どれかが出る。
// 絵と色は make-seasons.mjs（→ app/seasons.css）で作る。期間を変えるときは start だけ直せばよい
const SEASONS: { name: string; start: number; deco: string }[] = [
  { name: "yuki", start: 116, deco: "⛄❄️🧣" },
  { name: "hina", start: 204, deco: "🎎🌸🍡" },
  { name: "sakura", start: 304, deco: "🌸🐝🌷" },
  { name: "koinobori", start: 416, deco: "🎏🍃🎏" },
  { name: "tsuyu", start: 506, deco: "☔🐸🐌" },
  { name: "tanabata", start: 701, deco: "🎋⭐🎋" },
  { name: "natsu", start: 708, deco: "🌻🍉🐬" },
  { name: "tsukimi", start: 901, deco: "🎑🐰🌾" },
  { name: "halloween", start: 1001, deco: "🎃👻🍬" },
  { name: "momiji", start: 1101, deco: "🍁🌰🍄" },
  { name: "xmas", start: 1201, deco: "🎄🎅🎁" },
  { name: "newyear", start: 1226, deco: "🎍🐑🎍" },
];
const BIRTHDAY_DECO = "🎂";
// おたんじょうび（月×100＋日）。個人情報なのでコードには書かず、設定画面で入れて iPad の中だけに保存する
const BIRTHDAY_KEY = "oshitaku:birthday:v1";

// 来年以降の干支に自動で合わせる（1月は今年、12月は来年の干支）
const ETO = ["🐵", "🐔", "🐶", "🐗", "🐭", "🐮", "🐯", "🐰", "🐲", "🐍", "🐴", "🐑"];

// いまの背景。1日の区切りはチェックと同じ朝4時。?season=名前 を付けて開くと、その背景を試しに見られる
function currentSeason(birthday: number): { name: string; deco: string } {
  const preview = new URLSearchParams(location.search).get("season");
  if (preview === "birthday") return { name: "birthday", deco: BIRTHDAY_DECO };
  const d = new Date(Date.now() - DAY_START_HOUR * 3600 * 1000);
  const md = (d.getMonth() + 1) * 100 + d.getDate();
  const picked = SEASONS.filter((x) => x.name === preview)[0];
  if (!picked && birthday > 0 && md === birthday) return { name: "birthday", deco: BIRTHDAY_DECO };
  const started = SEASONS.filter((x) => x.start <= md);
  const season = picked || started[started.length - 1] || SEASONS[SEASONS.length - 1];
  if (season.name !== "newyear") return season;
  const year = d.getFullYear() + (d.getMonth() === 11 ? 1 : 0);
  return { ...season, deco: `🎍${ETO[year % 12]}🎍` };
}

// 2行になるとき、ことばの途中で切れないように「を・に・の」のあとと「（」の前だけで折り返す
function withBreaks(label: string) {
  return label
    .replace(/(..[をにの])(?=.{2})/g, "$1\u0000")
    .replace(/(.)（/g, "$1\u0000（")
    .split("\u0000")
    .map((part, i) => (
      <span key={i}>
        {i > 0 && <wbr />}
        {part}
      </span>
    ));
}

const groupOf = (item: Item) => item.group ?? 0;

const TABS: { key: TabKey; emoji: string; label: string }[] = [
  { key: "morning", emoji: "☀️", label: "あさ" },
  { key: "night", emoji: "🌙", label: "よる" },
];

function today(): string {
  const d = new Date(Date.now() - DAY_START_HOUR * 3600 * 1000);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function autoTab(): TabKey {
  const h = new Date().getHours();
  return h >= MORNING_START_HOUR && h < NIGHT_START_HOUR ? "morning" : "night";
}

function isDimTime(): boolean {
  const h = new Date().getHours();
  return h >= DIM_START_HOUR || h < DIM_END_HOUR;
}

// 暗い画面の文字を毎回少しずつ別の場所に出す（同じ場所に出し続けると焼き付くため）
function randomSpot(): { x: number; y: number } {
  return { x: 15 + Math.random() * 70, y: 20 + Math.random() * 60 };
}

// アプリを新しい版に読みこみ直す（保存したチェックや項目は消えない）。
// 古い版が残らないよう、毎回ちがう印（?r=時刻）を付けて読みこむ
function reloadApp() {
  location.replace(`${location.pathname}?r=${Date.now()}`);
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
  const [items, setItems] = useState<Items>(() => {
    let saved = load<Items>(ITEMS_KEY, DEFAULT_ITEMS);
    const morningVer = localStorage.getItem(MORNING_VER_KEY);
    if (morningVer === "2" || morningVer === "3") {
      // v4：「すいとう」の名前を変え、「おふとんをたたむ」「かみをむすぶ」を足した。ほかに直した項目は残す
      saved = { ...saved, morning: upgradeMorning(saved.morning) };
      localStorage.setItem(MORNING_VER_KEY, MORNING_VER);
    } else if (morningVer !== MORNING_VER) {
      localStorage.setItem(MORNING_VER_KEY, MORNING_VER);
      saved = { ...saved, morning: DEFAULT_ITEMS.morning };
    }
    if (localStorage.getItem(NIGHT_VER_KEY) !== NIGHT_VER) {
      localStorage.setItem(NIGHT_VER_KEY, NIGHT_VER);
      const add = DEFAULT_ITEMS.night.filter(
        (d) => NIGHT_V2_NEW_IDS.indexOf(d.id) >= 0 && !saved.night.some((i) => i.id === d.id || i.label === d.label),
      );
      if (add.length > 0) saved = { ...saved, night: [...saved.night, ...add] };
    }
    return saved;
  });
  const [done, setDone] = useState<Done>(() => {
    const saved = load<Done>(DONE_KEY, freshDone());
    return saved.day === today() ? saved : freshDone();
  });
  const [birthday, setBirthday] = useState<number>(() => load<number>(BIRTHDAY_KEY, 0));
  const [settings, setSettings] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  // 夜の暗い画面
  const [dim, setDim] = useState(isDimTime);
  const [awake, setAwake] = useState(false);
  const [spot, setSpot] = useState(randomSpot);
  const wakeTimer = useRef<number | null>(null);
  const wakeUp = () => {
    if (wakeTimer.current !== null) window.clearTimeout(wakeTimer.current);
    setAwake(true);
    wakeTimer.current = window.setTimeout(() => {
      wakeTimer.current = null;
      setAwake(false);
      setSpot(randomSpot());
    }, WAKE_MS);
  };
  // カードを並べる場所の大きさ（項目が増えても1画面に収まるよう、ここからカードの大きさを決める）
  const areaRef = useRef<HTMLElement | null>(null);
  const [area, setArea] = useState({ w: 0, h: 0 });

  // 文字がカードに収まっているかを実際に測り、はみ出していたら小さくする（毎回の表示のあと）。
  // 計算だけだと iPad の文字や絵文字の幅の違いで切れることがあるため、最後は実物で合わせる。
  // ①1行のまま小さくする → ②それでも入らなければ2行に折り返してさらに小さくする
  useLayoutEffect(() => {
    const labels = document.querySelectorAll<HTMLElement>(".app .card-label");
    labels?.forEach((el) => {
      // 毎回「計算した大きさ」から測り直す（名前を短くしたときに元の大きさへ戻すため）
      const start = Number(el.dataset.base) || parseFloat(el.style.fontSize) || 24;
      el.style.fontSize = `${start}px`;
      const tooBig = () => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
      el.style.whiteSpace = "nowrap";
      let size = start;
      const floor1 = Math.max(16, Math.floor(start * 0.7));
      while (tooBig() && size > floor1) {
        size -= 1;
        el.style.fontSize = `${size}px`;
      }
      if (!tooBig()) return;
      el.style.whiteSpace = "normal";
      size = start;
      el.style.fontSize = `${size}px`;
      while (tooBig() && size > 10) {
        size -= 1;
        el.style.fontSize = `${size}px`;
      }
    });
  });

  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const update = () => setArea({ w: el.clientWidth, h: el.clientHeight });
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    // 古い iPad（ResizeObserver が無い）向け
    const raf = requestAnimationFrame(update);
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", update);
    };
  }, []);

  // ホーム画面から開き直したときに、日付が変わっていればチェックをまっさらに戻し、タブも時刻に合わせる
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      const saved = load<Done>(DONE_KEY, freshDone());
      // 寝ているあいだに日付（朝4時）をまたいでいたら、新しい版に読みこみ直す（チェックは日付が変わったので自動でまっさら）
      if (saved.day !== today()) {
        reloadApp();
        return;
      }
      setDone(saved);
      setTab(autoTab());
      setDim(isDimTime());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  // 開いたままのとき：切りかえ時刻（6時・16時）をまたいだらタブを切りかえ、朝4時をまたいだらチェックをまっさらにする。
  // 子どもが自分でタブを押した場合は、次の切りかえ時刻まではそのままにする（またいだ瞬間だけ動かす）
  useEffect(() => {
    let lastTab = autoTab();
    let lastDay = today();
    const tick = () => {
      setDim(isDimTime());
      setSpot(randomSpot());
      const nowTab = autoTab();
      const nowDay = today();
      if (nowTab !== lastTab) {
        lastTab = nowTab;
        setTab(nowTab);
      }
      if (nowDay !== lastDay) {
        // 毎朝4時：チェックをまっさらにして、アプリを新しい版に読みこみ直す（画面が黒い時間なので使っている人はいない）
        lastDay = nowDay;
        localStorage.setItem(DONE_KEY, JSON.stringify(freshDone()));
        reloadApp();
        return;
      }
    };
    const id = window.setInterval(tick, CLOCK_CHECK_MS);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      if (wakeTimer.current !== null) window.clearTimeout(wakeTimer.current);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem(DONE_KEY, JSON.stringify(done));
  }, [done]);

  useEffect(() => {
    localStorage.setItem(BIRTHDAY_KEY, JSON.stringify(birthday));
  }, [birthday]);

  const season = currentSeason(birthday);
  const list = items[tab];
  const doneIds = done[tab];
  const count = list.filter((i) => doneIds.includes(i.id)).length;

  const groups = GROUPS[tab];
  // 列に並べる時間帯と、下の帯に並べる時間帯に分ける（番号は GROUPS の並びのまま）
  const colGroups = groups.map((_, g) => g).filter((g) => !groups[g].strip);
  const stripGroups = groups
    .map((_, g) => g)
    .filter((g) => groups[g].strip && list.some((i) => groupOf(i) === g));
  const split = colGroups.length > 1;
  const layout = computeLayout(
    colGroups.map((g) => list.filter((i) => groupOf(i) === g)),
    colGroups.map((g) => !!groups[g].title),
    area,
    split,
  );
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

  const renderCard = (item: Item, size: CardSize) => {
    const isDone = doneIds.includes(item.id);
    return (
      <button
        key={item.id}
        className={`card ${size.vertical ? "vertical" : "horizontal"} ${isDone ? "done" : ""}`}
        onClick={() => toggle(item.id)}
        aria-pressed={isDone}
      >
        <span className="card-emoji" style={{ fontSize: size.emoji }}>
          {item.emoji}
        </span>
        <span className="card-label" data-base={size.label} style={{ fontSize: size.label }}>
          {withBreaks(item.label)}
        </span>
        {isDone && (
          <span className="stamp" style={{ fontSize: size.stamp }}>
            できた！
          </span>
        )}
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
    <main
      className={`app ${tab} season-${season.name}`}
      // 明るく戻しているあいだに画面をさわったら、明るい時間を延ばす
      onClickCapture={() => {
        if (dim && awake) wakeUp();
      }}
    >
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

      {/* 時間帯ごとに左右へ縦割り（夜）。1つだけのとき（朝）は見出しなしで全面に並べる */}
      <section
        ref={areaRef}
        className={`columns ${split ? "split" : "single"}`}
        style={{ gridTemplateColumns: layout.map((l) => `${l.cols}fr`).join(" ") }}
      >
        {colGroups.map((g, ci) => {
          const grp = groups[g];
          const now = isNow(grp);
          const l = layout[ci];
          const rowItems = list.filter((i) => groupOf(i) === g);
          return (
            <div key={g} className={`col ${now ? "now" : ""}`}>
              {grp.title && (
                <h3 className="col-head">
                  {grp.title}
                  {now && <span className="now-badge">いま</span>}
                </h3>
              )}
              <div
                className="col-grid"
                style={{
                  gridTemplateColumns: `repeat(${l.cols}, minmax(0, 1fr))`,
                  gridAutoRows: `${l.size.rowH}px`,
                }}
              >
                {rowItems.map((item) => renderCard(item, l.size))}
                {rowItems.length === 0 && !split && (
                  <p className="empty">⚙️ を ながおしして、おしたくを ついかしてね</p>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {stripGroups.map((g) => {
        const rowItems = list.filter((i) => groupOf(i) === g);
        const cols = Math.min(STRIP_MAX_COLS, rowItems.length);
        return (
          <section key={g} className="strip">
            <h3 className="strip-head">{groups[g].title}</h3>
            <div
              className="col-grid strip-grid"
              style={{
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                gridAutoRows: `${STRIP_SIZE.rowH}px`,
              }}
            >
              {rowItems.map((item) => renderCard(item, STRIP_SIZE))}
            </div>
          </section>
        );
      })}

      <div className="reset-row">
        <div className="season-deco" aria-hidden="true">
          {season.deco}
          {season.name === "birthday" && <span className="season-msg">おたんじょうび おめでとう！</span>}
        </div>
        <button
          className="reset-btn"
          onClick={() => {
            if (confirm(`${tab === "morning" ? "あさ" : "よる"}の「できた！」を ぜんぶ もとに もどしますか？`))
              resetTab();
          }}
        >
          🔄 リセット
        </button>
        {/* ホーム画面から開いたアプリには再読み込みボタンが無いので、新しい版を読みこむためのボタン（毎朝4時にも自動で行う） */}
        <button className="reload-btn" onClick={reloadApp}>
          📲 こうしん
        </button>
      </div>

      {celebrate && <Celebration tab={tab} onClose={() => setCelebrate(false)} />}

      {settings && (
        <Settings
          items={items}
          setItems={setItems}
          initialTab={tab}
          birthday={birthday}
          setBirthday={setBirthday}
          onResetToday={() => setDone(freshDone())}
          onClose={() => setSettings(false)}
        />
      )}

      {dim && !awake && (
        <div className="night-dim" onClick={wakeUp} role="button" aria-label="さわると あかるくなる">
          <div className="night-dim-msg" style={{ left: `${spot.x}%`, top: `${spot.y}%` }}>
            <div className="night-dim-moon">🌙</div>
            <div>おやすみなさい</div>
            <div className="night-dim-hint">さわると すこし あかるくなるよ</div>
          </div>
        </div>
      )}
    </main>
  );
}

type CardSize = { rowH: number; emoji: number; label: number; stamp: number; vertical: boolean };

// 下の帯（「あったら」）のカードの大きさ。帯は1行に最大4つ、超えたら2行目へ
const STRIP_MAX_COLS = 4;
const STRIP_SIZE: CardSize = { rowH: 64, emoji: 34, label: 24, stamp: 22, vertical: false };
type ColLayout = { cols: number; size: CardSize };

const GAP = 12; // カードどうしのすきま（CSS の .col-grid gap と合わせる）
const HEAD_H = 46; // 時間帯の見出しの高さ（CSS の .col-head の高さ＋下の余白）
const COL_PAD = 28; // 時間帯の枠の上下の余白

// 項目の数と画面の大きさから、何列に並べるか・カードの高さ・文字の大きさを決める。
// どんなに項目が増えても、はみ出さずに1画面に収めるのが目的。
// 列数の組み合わせを全部ためして、「いちばん小さくなる文字」がいちばん大きくなる並べ方を選ぶ。
function computeLayout(
  groups: Item[][],
  hasHead: boolean[],
  area: { w: number; h: number },
  split: boolean,
): ColLayout[] {
  // 画面の大きさがまだ測れていないとき（最初の一瞬）は、だいたいの値で並べる
  const W = area.w || 1100;
  const H = area.h || 520;
  const maxCols = split ? 3 : 5;
  const SAFETY = 16; // 計算と実際のずれでわずかにはみ出さないための余裕

  const sizeFor = (g: Item[], i: number, c: number, cardW: number): CardSize => {
    const n = Math.max(1, g.length);
    const rows = Math.ceil(n / c);
    const avail = H - SAFETY - (split ? COL_PAD : 0) - (hasHead[i] ? HEAD_H : 0);
    const maxRowH = split ? 120 : 200;
    const rowH = Math.max(40, Math.min(maxRowH, Math.floor((avail - (rows - 1) * GAP) / rows)));
    // 9文字以上の名前は2行に折り返す前提で数える（長い名前が1つあるだけで全部の文字が小さくなるのを防ぐ）
    const longest = Math.max(
      2,
      ...g.map((it) => {
        const len = Array.from(it.label).length;
        return len > 8 ? Math.max(8, Math.ceil(len / 2) + 1) : len;
      }),
    );
    const vertical = !split && rowH >= 150;
    let emoji: number;
    let label: number;
    if (vertical) {
      emoji = Math.min(76, rowH * 0.42);
      label = Math.min(30, rowH * 0.17, (cardW - 28) / longest);
    } else {
      emoji = Math.min(52, rowH * 0.5, cardW * 0.18);
      label = Math.min(28, rowH * 0.32, (cardW - 36 - emoji - 12) / longest);
    }
    label = Math.max(12, Math.floor(label));
    emoji = Math.max(22, Math.floor(emoji));
    const stamp = Math.max(16, Math.min(40, Math.floor(rowH * 0.28)));
    return { rowH, emoji, label, stamp, vertical };
  };

  // 列数の組み合わせ（例：夜なら [1〜3列, 1〜3列]）をすべて作る
  let combos: number[][] = [[]];
  groups.forEach((g) => {
    const lim = Math.min(maxCols, Math.max(1, g.length));
    const next: number[][] = [];
    combos.forEach((cb) => {
      for (let c = 1; c <= lim; c++) next.push([...cb, c]);
    });
    combos = next;
  });

  let best: ColLayout[] = [];
  let bestScore = -1;
  combos.forEach((cb) => {
    const sumCols = cb.reduce((a, b) => a + b, 0);
    const innerW = W - (groups.length - 1) * 20 - (split ? groups.length * 28 : 0);
    const res = groups.map((g, i) => {
      const cardW = (innerW * cb[i]) / sumCols / cb[i] - GAP;
      return { cols: cb[i], size: sizeFor(g, i, cb[i], cardW) };
    });
    // 文字の小ささを一番の基準に、次に絵の大きさ、同じなら列の少ない方
    const score =
      Math.min(...res.map((r) => r.size.label)) * 1000 +
      Math.min(...res.map((r) => r.size.emoji)) * 10 -
      sumCols;
    if (score > bestScore) {
      bestScore = score;
      best = res;
    }
  });
  return best;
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
  birthday,
  setBirthday,
  onResetToday,
  onClose,
}: {
  items: Items;
  setItems: (fn: (prev: Items) => Items) => void;
  initialTab: TabKey;
  birthday: number;
  setBirthday: (v: number) => void;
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

        <div className="birthday-row">
          <span>🎂 おたんじょうび（この日だけ背景が変わります）</span>
          <select
            aria-label="おたんじょうびの月"
            value={Math.floor(birthday / 100)}
            onChange={(e) => {
              const m = Number(e.target.value);
              setBirthday(m === 0 ? 0 : m * 100 + (birthday % 100 || 1));
            }}
          >
            <option value={0}>なし</option>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1}月
              </option>
            ))}
          </select>
          <select
            aria-label="おたんじょうびの日"
            value={birthday % 100 || 1}
            disabled={birthday === 0}
            onChange={(e) => setBirthday(Math.floor(birthday / 100) * 100 + Number(e.target.value))}
          >
            {Array.from({ length: 31 }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1}日
              </option>
            ))}
          </select>
        </div>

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
