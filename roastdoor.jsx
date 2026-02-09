import { useState, useEffect, useCallback } from "react";

/* ═══════════════════════════════════════════════════════════
   UTILS
   ═══════════════════════════════════════════════════════════ */
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const codeGen = () => Array.from({ length: 5 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join("");
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/* ═══════════════════════════════════════════════════════════
   STORAGE — window.storage, shared so all users see the same roast
   ═══════════════════════════════════════════════════════════ */
const DB = {
  async get(code) {
    try { const r = await window.storage.get("roast:" + code, true); return r ? JSON.parse(r.value) : null; }
    catch { return null; }
  },
  async set(code, data) {
    try { await window.storage.set("roast:" + code, JSON.stringify(data), true); } catch {}
  },
};

/* ═══════════════════════════════════════════════════════════
   AI SUGGESTIONS — Anthropic Messages API
   ═══════════════════════════════════════════════════════════ */
async function fetchSuggestions(name, context) {
  const prompt = `You are a comedy writer for "Roastdoor", a Glassdoor-style birthday roast app. Friends write anonymous performance reviews of the birthday person.

Generate 3 funny review suggestions for "${name}"${context ? ` (context: ${context})` : ""}.

Each must be a JSON object with:
- stars: 1-5 (vary them — one low, one mid, one high)
- headline: witty review title, max 8 words
- pros: funny positive traits, 1-2 vivid sentences
- cons: humorous complaints, 1-2 vivid sentences
- advice: comedic "advice to management", 1 short sentence

Tone: birthday-roast — affectionate to savage, funny not mean.

Respond ONLY with a raw JSON array, no markdown, no backticks:
[{"stars":3,"headline":"...","pros":"...","cons":"...","advice":"..."},...]`;

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514", max_tokens: 1024,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const data = await res.json();
    const text = (data.content || []).map(c => c.text || "").join("");
    return JSON.parse(text.replace(/```json|```/g, "").trim());
  } catch { return null; }
}

/* ═══════════════════════════════════════════════════════════
   SMALL COMPONENTS — defined outside main fn for stable refs
   ═══════════════════════════════════════════════════════════ */
const Stars = ({ n, sz = 15 }) => (
  <span style={{ letterSpacing: 1 }}>
    {[1,2,3,4,5].map(i => <span key={i} style={{ color: i <= n ? "#FF6B35" : "#262626", fontSize: sz }}>★</span>)}
  </span>
);

const StarPicker = ({ value, onChange }) => (
  <div style={{ display: "flex", gap: 6, justifyContent: "center", margin: "8px 0" }}>
    {[1,2,3,4,5].map(i => (
      <button key={i} onClick={() => onChange(i)} style={{
        background: "none", border: "none", fontSize: 34, cursor: "pointer",
        color: i <= value ? "#FF6B35" : "#262626", padding: 2,
        transition: "transform .12s", transform: i <= value ? "scale(1.15)" : "scale(1)",
      }}>★</button>
    ))}
  </div>
);

const Toast = ({ msg }) => msg ? (
  <div style={{
    position: "fixed", top: 14, left: "50%", transform: "translateX(-50%)", zIndex: 999,
    background: "#FF6B35", color: "#fff", padding: "10px 22px", borderRadius: 14,
    fontSize: 13, fontWeight: 600, boxShadow: "0 4px 20px rgba(255,107,53,.35)",
    animation: "slideDown .3s ease", whiteSpace: "nowrap",
  }}>{msg}</div>
) : null;

const Spinner = ({ text }) => (
  <div style={{ textAlign: "center", padding: "28px 0" }}>
    <div style={{ fontSize: 28, animation: "pulse 1.2s infinite" }}>🤖</div>
    <div style={{ color: "#7B61FF", fontSize: 12, marginTop: 6 }}>{text}</div>
  </div>
);

/* ═══════════════════════════════════════════════════════════
   REVIEW CARD  — own component, uses useState for reply toggle
   ═══════════════════════════════════════════════════════════ */
const ReviewCard = ({ r, name }) => {
  const share = () => {
    const s = "★".repeat(r.stars) + "☆".repeat(5 - r.stars);
    const t = `${s} — "${r.headline}"\n\n✅ ${r.pros}\n❌ ${r.cons}${r.advice ? "\n💡 " + r.advice : ""}\n\n— Anon review of ${name} on Roastdoor 🔥`;
    window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank");
  };
  return (
    <div style={S.rvCard}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Stars n={r.stars} />
        <span style={{ fontStyle: "italic", color: "#bbb", fontSize: 13 }}>"{r.headline}"</span>
      </div>
      <div style={{ marginTop: 10 }}>
        <div style={S.rRow}><span style={S.rLbl}>✅</span><span style={S.rTxt}>{r.pros}</span></div>
        <div style={S.rRow}><span style={S.rLbl}>❌</span><span style={S.rTxt}>{r.cons}</span></div>
        {r.advice && <div style={S.rRow}><span style={S.rLbl}>💡</span><span style={S.rTxt}>{r.advice}</span></div>}
      </div>
      <button style={S.shareBtn} onClick={share}>📲 Share</button>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════
   SUGGESTION CARD
   ═══════════════════════════════════════════════════════════ */
const SuggestionCard = ({ s, onPick }) => (
  <div onClick={onPick} style={S.sugCard}
    onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(123,97,255,.45)"; e.currentTarget.style.background = "rgba(123,97,255,.08)"; }}
    onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(123,97,255,.15)"; e.currentTarget.style.background = "rgba(123,97,255,.03)"; }}>
    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
      <Stars n={s.stars} sz={12} />
      <span style={{ fontStyle: "italic", color: "#ccc", fontSize: 12 }}>"{s.headline}"</span>
    </div>
    <div style={{ fontSize: 12, color: "#888", lineHeight: 1.55 }}>
      <span>✅ {s.pros}</span><br />
      <span>❌ {s.cons}</span>
      {s.advice && <><br /><span>💡 {s.advice}</span></>}
    </div>
    <div style={{ marginTop: 6, fontSize: 10, color: "#7B61FF", fontWeight: 700, letterSpacing: .5 }}>TAP TO USE ↑</div>
  </div>
);

/* ═══════════════════════════════════════════════════════════
   MAIN APP
   ═══════════════════════════════════════════════════════════ */
export default function Roastdoor() {
  const [screen, setScreen]       = useState("home");
  const [roast, setRoast]         = useState(null);
  const [form, setForm]           = useState({});
  const [note, setNote]           = useState(null);
  const [busy, setBusy]           = useState(false);
  const [suggestions, setSug]     = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const notify = useCallback((m) => { setNote(m); setTimeout(() => setNote(null), 2400); }, []);
  const f = (k, v) => setForm(p => ({ ...p, [k]: v }));

  /* ── actions ── */
  const create = async () => {
    const name = (form.name || "").trim();
    if (!name) return notify("Enter a name!");
    const code = codeGen();
    const data = { code, name, ctx: (form.ctx || "").trim(), reviews: [], ts: Date.now() };
    await DB.set(code, data);
    setRoast(data); setForm({}); setScreen("created");
  };

  const join = async () => {
    const c = (form.code || "").trim().toUpperCase();
    if (!c) return notify("Enter a code");
    setBusy(true);
    const data = await DB.get(c);
    setBusy(false);
    if (!data) return notify("No roast found — check code");
    setRoast(data); setForm({}); setScreen("view");
  };

  const submit = async () => {
    const { stars, headline, pros, cons, advice } = form;
    if (!headline?.trim() || !pros?.trim() || !cons?.trim()) return notify("Fill headline, pros & cons");
    setBusy(true);
    const fresh = await DB.get(roast.code);
    if (!fresh) { setBusy(false); return notify("Roast not found"); }
    fresh.reviews.push({
      id: uid(), stars: stars || 3,
      headline: headline.trim(), pros: pros.trim(), cons: cons.trim(),
      advice: (advice || "").trim(), ts: Date.now(),
    });
    await DB.set(roast.code, fresh);
    setBusy(false);
    setRoast(fresh); setForm({}); setSug(null); setScreen("view");
    notify("Review submitted! 🔥");
  };

  const refresh = async () => {
    if (!roast) return;
    setBusy(true);
    const fresh = await DB.get(roast.code);
    setBusy(false);
    if (fresh) { setRoast(fresh); notify("Refreshed!"); }
  };

  const genAI = async () => {
    setAiLoading(true); setSug(null);
    const result = await fetchSuggestions(roast.name, roast.ctx);
    setAiLoading(false);
    if (result && Array.isArray(result) && result.length) setSug(result);
    else notify("AI stumbled — try again!");
  };

  const pick = (s) => {
    setForm({ stars: s.stars, headline: s.headline, pros: s.pros, cons: s.cons, advice: s.advice });
    setSug(null); notify("Loaded — edit or submit!");
  };

  const invite = () => {
    if (!roast) return;
    const t = `🔥 Roast ${roast.name} on Roastdoor!\n\nCode: ${roast.code}\n\nDrop an anonymous Glassdoor-style review. Be funny.\n\n👉 Open Roastdoor & enter the code!`;
    window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank");
  };

  const awards = () => {
    if (!roast || roast.reviews.length < 3) return null;
    const rv = roast.reviews, used = new Set();
    const pk = (sorted) => { const f = sorted.find(r => !used.has(r.id)); if (f) used.add(f.id); return f || sorted[0]; };
    return [
      { e: "🏆", t: "Most Brutal", s: "Hit too close to home", r: pk([...rv].sort((a,b) => a.stars - b.stars)) },
      { e: "🎯", t: "Suspiciously Accurate", s: "They know too much", r: pk([...rv].sort((a,b) => b.stars - a.stars)) },
      { e: "😴", t: "Laziest Effort", s: "We see you, one-liner", r: pk([...rv].sort((a,b) => (a.pros.length+a.cons.length)-(b.pros.length+b.cons.length))) },
    ];
  };

  /* ══════════════════════════════════════════════════════════
     SCREENS — plain functions, no hooks
     ══════════════════════════════════════════════════════════ */

  /* ── HOME ── */
  const Home = () => (
    <div style={S.wrap}>
      <div style={S.hero}>
        <div style={{ fontSize: 52, animation: "float 3s ease-in-out infinite" }}>🔥</div>
        <h1 style={S.brand}>ROASTDOOR</h1>
        <p style={S.sub}>Anonymous Glassdoor-style birthday reviews<br/>from people who know you too well</p>
        <p style={S.tag}>It's a roast, not a burn — everyone leaves smiling.</p>
      </div>

      {/* CREATE */}
      <div style={S.card}>
        <div style={{ fontSize: 32 }}>🎂</div>
        <h2 style={S.cTitle}>Start a Roast</h2>
        <p style={S.cDesc}>Create a review page. Share the code. Sit back.</p>
        <label style={S.lbl}>Who's getting roasted?</label>
        <input style={S.inp} placeholder='e.g. "Rahul"' value={form.name || ""}
          onChange={e => f("name", e.target.value)} onKeyDown={e => e.key === "Enter" && create()} />
        <label style={S.lbl}>Context <span style={{ fontWeight: 400, color: "#555" }}>(helps AI write funnier reviews)</span></label>
        <input style={S.inp} placeholder='e.g. "gym bro, always late, MBA friend"' value={form.ctx || ""}
          onChange={e => f("ctx", e.target.value)} onKeyDown={e => e.key === "Enter" && create()} />
        <button style={S.pri} onClick={create}>Create Roast 🔥</button>
      </div>

      {/* JOIN */}
      <div style={{ ...S.card, marginTop: 14 }}>
        <div style={{ fontSize: 32 }}>🎟</div>
        <h2 style={S.cTitle}>Join a Roast</h2>
        <p style={S.cDesc}>Got a code? Jump in.</p>
        <input style={S.codeinp} placeholder="ABCDE" maxLength={5}
          value={form.code || ""} onChange={e => f("code", e.target.value)}
          onKeyDown={e => e.key === "Enter" && join()} />
        <button style={S.sec} onClick={join}>{busy ? "Loading…" : "Join the Roast 🤝"}</button>
      </div>

      <div style={S.how}>
        <div style={{ fontSize: 11, color: "#555", textTransform: "uppercase", letterSpacing: 2, marginBottom: 12 }}>How it works</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          {[["🎂","Create","Name + context"],["📲","Share","Send the code"],["✍️","Roast","AI-helped reviews"]].map(([e,t,d],i) => (
            <div key={i} style={S.step}>
              <div style={{ fontSize: 22 }}>{e}</div>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#FF6B35", marginTop: 5 }}>{t}</div>
              <div style={{ fontSize: 9, color: "#555", marginTop: 2 }}>{d}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  /* ── CREATED ── */
  const Created = () => (
    <div style={S.wrap}>
      <div style={{ textAlign: "center", padding: "28px 0" }}>
        <div style={{ fontSize: 52, animation: "float 2s ease-in-out infinite" }}>🎉</div>
        <h1 style={{ ...S.brand, fontSize: 22, marginTop: 8 }}>{roast.name}'s Roast is Live!</h1>
        <p style={{ color: "#777", fontSize: 13, marginTop: 6 }}>Share this code with friends</p>
      </div>
      <div style={S.codeBox}>
        <div style={{ fontSize: 9, color: "#666", textTransform: "uppercase", letterSpacing: 2 }}>Roast Code</div>
        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 38, color: "#FFD700", letterSpacing: 10, marginTop: 6 }}>{roast.code}</div>
      </div>
      <button style={S.wa} onClick={invite}>📲 Share via WhatsApp</button>
      <button style={S.pri} onClick={() => setScreen("view")}>View Roast Page →</button>
      <button style={S.ghost} onClick={() => { setRoast(null); setForm({}); setScreen("home"); }}>← Start Over</button>
    </div>
  );

  /* ── VIEW ROAST ── */
  const View = () => {
    if (!roast) return null;
    const revs = [...roast.reviews].sort((a, b) => b.ts - a.ts);
    const avg = revs.length ? (revs.reduce((s, r) => s + r.stars, 0) / revs.length).toFixed(1) : "—";
    const aw = awards();

    return (
      <div style={S.wrap}>
        <button style={S.back} onClick={() => { setRoast(null); setForm({}); setScreen("home"); }}>← Home</button>

        {/* header */}
        <div style={{ textAlign: "center", paddingBottom: 16, borderBottom: "1px solid #1a1a1a", marginBottom: 14 }}>
          <div style={{ fontSize: 36 }}>🔥</div>
          <h1 style={{ ...S.brand, fontSize: 22, marginTop: 4 }}>{roast.name}</h1>
          <div style={{ color: "#555", fontSize: 11, marginTop: 2 }}>Annual Performance Review</div>
          {roast.ctx && <div style={{ color: "#444", fontSize: 11, fontStyle: "italic", marginTop: 4 }}>"{roast.ctx}"</div>}
          <div style={{ display: "flex", justifyContent: "center", gap: 14, marginTop: 12 }}>
            <div style={S.stat}><div style={S.statN}>{revs.length}</div><div style={S.statL}>Reviews</div></div>
            <div style={S.stat}><div style={S.statN}>{avg}</div><div style={S.statL}>Rating</div></div>
          </div>
        </div>

        {/* code + invite */}
        <div style={S.codeBox}>
          <div style={{ fontSize: 9, color: "#555", textTransform: "uppercase", letterSpacing: 2 }}>Roast Code</div>
          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 20, color: "#FFD700", letterSpacing: 6, marginTop: 4 }}>{roast.code}</div>
          <button style={{ ...S.wa, marginTop: 8, fontSize: 11, padding: "8px 16px" }} onClick={invite}>📲 Invite Friends</button>
        </div>

        <button style={S.pri} onClick={() => { setForm({ stars: 3 }); setSug(null); setScreen("write"); }}>✍️ Write Anonymous Review</button>
        {aw && <button style={S.accent} onClick={() => setScreen("awards")}>🏆 View Awards</button>}
        <button style={S.ghost} onClick={refresh}>{busy ? "Refreshing…" : "🔄 Refresh Reviews"}</button>

        {/* reviews */}
        <div style={{ marginTop: 14 }}>
          <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: 16, marginBottom: 10 }}>Anonymous Reviews ({revs.length})</h2>
          {revs.length > 0 ? revs.map(r => <ReviewCard key={r.id} r={r} name={roast.name} />) : (
            <div style={{ textAlign: "center", padding: "28px 0" }}>
              <div style={{ fontSize: 40 }}>✍️</div>
              <p style={{ color: "#555", marginTop: 8, fontSize: 13 }}>No reviews yet — be the first!</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  /* ── WRITE REVIEW ── */
  const Write = () => {
    if (!roast) return null;
    return (
      <div style={S.wrap}>
        <button style={S.back} onClick={() => { setSug(null); setForm({}); setScreen("view"); }}>← Back</button>
        <div style={S.card}>
          <div style={{ fontSize: 32 }}>✍️</div>
          <h2 style={S.cTitle}>Review {roast.name}</h2>
          <p style={S.cDesc}>Be brutal. Be funny. It's anonymous.</p>

          {/* AI block */}
          {!suggestions && !aiLoading && (
            <button style={S.aiBtn} onClick={genAI}>🤖 Help Me Roast (AI)</button>
          )}
          {aiLoading && <Spinner text="AI is crafting roasts…" />}
          {suggestions && (
            <div style={{ marginBottom: 14, textAlign: "left" }}>
              <div style={{ fontSize: 11, color: "#7B61FF", fontWeight: 700, marginBottom: 8, textAlign: "center" }}>Pick one or write your own</div>
              {suggestions.map((s, i) => <SuggestionCard key={i} s={s} onPick={() => pick(s)} />)}
              <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 4 }}>
                <button style={{ ...S.ghost, fontSize: 11, marginTop: 0 }} onClick={() => setSug(null)}>Dismiss</button>
                <button style={{ ...S.ghost, fontSize: 11, marginTop: 0, color: "#7B61FF" }} onClick={genAI}>Regenerate</button>
              </div>
            </div>
          )}

          <label style={S.lbl}>Star Rating</label>
          <StarPicker value={form.stars || 3} onChange={v => f("stars", v)} />
          <label style={S.lbl}>Review Headline</label>
          <input style={S.inp} placeholder='"Would not recommend to a friend"'
            value={form.headline || ""} onChange={e => f("headline", e.target.value)} />
          <label style={S.lbl}>Pros ✅</label>
          <textarea style={S.ta} rows={3} placeholder="What's good about knowing them?"
            value={form.pros || ""} onChange={e => f("pros", e.target.value)} />
          <label style={S.lbl}>Cons ❌</label>
          <textarea style={S.ta} rows={3} placeholder="What drives you insane?"
            value={form.cons || ""} onChange={e => f("cons", e.target.value)} />
          <label style={S.lbl}>Advice to Management 💡 <span style={{ fontWeight: 400, color: "#555" }}>(optional)</span></label>
          <textarea style={S.ta} rows={2} placeholder="What should they change?"
            value={form.advice || ""} onChange={e => f("advice", e.target.value)} />
          <button style={S.pri} onClick={submit}>{busy ? "Submitting…" : "🔥 Submit Anonymously"}</button>
        </div>
      </div>
    );
  };

  /* ── AWARDS ── */
  const Awards = () => {
    const aw = awards();
    if (!roast || !aw) return null;
    return (
      <div style={S.wrap}>
        <button style={S.back} onClick={() => setScreen("view")}>← Back</button>
        <div style={{ textAlign: "center", padding: "20px 0" }}>
          <div style={{ fontSize: 48 }}>🏆</div>
          <h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: 22, color: "#FFD700", marginTop: 6 }}>Annual Awards</h1>
          <p style={{ color: "#666", fontSize: 12, marginTop: 4 }}>{roast.name}'s Performance Review</p>
        </div>
        {aw.map((a, i) => (
          <div key={i} style={S.awCard}>
            <div style={{ fontSize: 32 }}>{a.e}</div>
            <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 16, color: "#FFD700", marginTop: 4 }}>{a.t}</div>
            <div style={{ color: "#666", fontSize: 11, fontStyle: "italic" }}>{a.s}</div>
            <div style={{ ...S.rvCard, margin: "12px 0 0", textAlign: "left" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Stars n={a.r.stars} sz={12} />
                <span style={{ fontStyle: "italic", color: "#aaa", fontSize: 12 }}>"{a.r.headline}"</span>
              </div>
              <div style={{ marginTop: 6, fontSize: 12, color: "#777" }}>
                <div>✅ {a.r.pros}</div><div style={{ marginTop: 3 }}>❌ {a.r.cons}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  /* ══════════════════════════════════════════════════════════
     RENDER
     ══════════════════════════════════════════════════════════ */
  return (
    <div style={S.app}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Outfit:wght@300;400;500;600;700&family=JetBrains+Mono:wght@500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::placeholder { color: #444; }
        textarea:focus, input:focus { outline: none; border-color: #FF6B35 !important; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        @keyframes slideDown { from { opacity:0; transform:translateY(-14px); } to { opacity:1; transform:translateY(0); } }
        @keyframes float { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-5px); } }
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:.4; } }
        ::-webkit-scrollbar { width:3px; } ::-webkit-scrollbar-thumb { background:#333; border-radius:4px; }
      `}</style>
      <Toast msg={note} />
      {screen === "home"    && Home()}
      {screen === "created" && Created()}
      {screen === "view"    && View()}
      {screen === "write"   && Write()}
      {screen === "awards"  && Awards()}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   STYLES
   ═══════════════════════════════════════════════════════════ */
const S = {
  app: { minHeight: "100vh", fontFamily: "'Outfit',sans-serif", color: "#e0dbd2", background: "linear-gradient(180deg,#08080a,#0e0c08 45%,#08080a)" },
  wrap: { maxWidth: 440, margin: "0 auto", padding: "14px 14px 72px", animation: "fadeIn .3s ease" },
  hero: { textAlign: "center", padding: "28px 0 18px" },
  brand: { fontFamily: "'Playfair Display',serif", fontSize: 34, color: "#FF6B35", letterSpacing: 3 },
  sub: { color: "#777", fontSize: 13, lineHeight: 1.6, marginTop: 6 },
  tag: { color: "#FF6B35", fontSize: 11, fontStyle: "italic", marginTop: 6, opacity: .65 },

  card: { background: "rgba(255,255,255,.02)", border: "1px solid rgba(255,255,255,.05)", borderRadius: 18, padding: 22, textAlign: "center" },
  cTitle: { fontFamily: "'Playfair Display',serif", fontSize: 18, marginTop: 4 },
  cDesc: { color: "#777", fontSize: 12, marginTop: 4, marginBottom: 14, lineHeight: 1.5 },

  lbl: { display: "block", textAlign: "left", fontSize: 11, fontWeight: 600, color: "#888", marginTop: 12, marginBottom: 4 },
  inp: { width: "100%", padding: "12px 13px", background: "rgba(255,255,255,.035)", border: "1px solid rgba(255,255,255,.07)", borderRadius: 11, color: "#e0dbd2", fontSize: 14, fontFamily: "'Outfit',sans-serif" },
  codeinp: { width: "100%", padding: "12px 13px", background: "rgba(255,255,255,.035)", border: "1px solid rgba(255,255,255,.07)", borderRadius: 11, color: "#e0dbd2", fontSize: 22, fontFamily: "'JetBrains Mono',monospace", textTransform: "uppercase", letterSpacing: 6, textAlign: "center" },
  ta: { width: "100%", padding: "12px 13px", background: "rgba(255,255,255,.035)", border: "1px solid rgba(255,255,255,.07)", borderRadius: 11, color: "#e0dbd2", fontSize: 14, fontFamily: "'Outfit',sans-serif", resize: "vertical" },

  pri: { background: "linear-gradient(135deg,#FF6B35,#d94f1a)", color: "#fff", border: "none", borderRadius: 13, padding: "13px 18px", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "'Outfit',sans-serif", width: "100%", marginTop: 10, boxShadow: "0 3px 12px rgba(255,107,53,.2)" },
  sec: { background: "rgba(255,107,53,.06)", color: "#FF6B35", border: "1px solid rgba(255,107,53,.16)", borderRadius: 13, padding: "13px 18px", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "'Outfit',sans-serif", width: "100%", marginTop: 10 },
  accent: { background: "rgba(255,215,0,.06)", color: "#FFD700", border: "1px solid rgba(255,215,0,.16)", borderRadius: 13, padding: "13px 18px", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "'Outfit',sans-serif", width: "100%", marginTop: 10 },
  aiBtn: { background: "linear-gradient(135deg,#7B61FF,#5B3FD4)", color: "#fff", border: "none", borderRadius: 13, padding: "13px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "'Outfit',sans-serif", width: "100%", marginBottom: 14, boxShadow: "0 3px 14px rgba(123,97,255,.2)", letterSpacing: .3 },
  ghost: { background: "none", border: "none", color: "#666", fontSize: 12, cursor: "pointer", fontFamily: "'Outfit',sans-serif", padding: "6px 0", marginTop: 6, display: "block", width: "100%", textAlign: "center" },
  back: { background: "none", border: "none", color: "#666", fontSize: 12, cursor: "pointer", fontFamily: "'Outfit',sans-serif", padding: "6px 0 10px" },
  wa: { background: "#25D366", color: "#fff", border: "none", borderRadius: 11, padding: "12px 18px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'Outfit',sans-serif", width: "100%", marginTop: 8 },

  codeBox: { background: "rgba(255,215,0,.025)", border: "1px dashed rgba(255,215,0,.12)", borderRadius: 14, padding: 16, textAlign: "center", marginBottom: 10 },
  stat: { background: "rgba(255,107,53,.05)", borderRadius: 10, padding: "8px 18px", textAlign: "center" },
  statN: { fontFamily: "'Playfair Display',serif", fontSize: 20, color: "#FF6B35" },
  statL: { fontSize: 8, color: "#666", marginTop: 1, textTransform: "uppercase", letterSpacing: 1 },

  rvCard: { background: "rgba(255,255,255,.02)", border: "1px solid rgba(255,255,255,.05)", borderRadius: 13, padding: 16, marginBottom: 10 },
  rRow: { display: "flex", gap: 6, marginTop: 6, fontSize: 13, lineHeight: 1.5, alignItems: "baseline" },
  rLbl: { flexShrink: 0, fontSize: 13 },
  rTxt: { color: "#999" },
  shareBtn: { marginTop: 10, background: "rgba(37,211,102,.05)", color: "#25D366", border: "1px solid rgba(37,211,102,.12)", borderRadius: 8, padding: "6px 10px", fontSize: 10, cursor: "pointer", fontFamily: "'Outfit',sans-serif", fontWeight: 600 },

  sugCard: { background: "rgba(123,97,255,.03)", border: "1px solid rgba(123,97,255,.15)", borderRadius: 12, padding: 14, cursor: "pointer", marginBottom: 8, transition: "border-color .15s, background .15s", textAlign: "left" },
  awCard: { background: "rgba(255,215,0,.02)", border: "1px solid rgba(255,215,0,.08)", borderRadius: 16, padding: 18, marginBottom: 12, textAlign: "center" },

  how: { marginTop: 22, textAlign: "center" },
  step: { background: "rgba(255,255,255,.02)", border: "1px solid rgba(255,255,255,.04)", borderRadius: 12, padding: 12 },
};
