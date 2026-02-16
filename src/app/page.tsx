'use client';

import { useState, useCallback, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Toast,
  Spinner,
  Stars,
  StarPicker,
  SuggestionCard,
  ReviewCard,
  ReactionTicker,
} from '@/components';
import type { Roast, Review, Suggestion, ReactionType, RoastIndexEntry } from '@/lib/types';

// ═══════════════════════════════════════════════════════════
// ROASTDOOR — Main Application
// ═══════════════════════════════════════════════════════════

type Screen = 'home' | 'generating' | 'created' | 'view' | 'write' | 'awards';
type SortMode = 'new' | 'hot';

export default function Roastdoor() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gradient-to-b from-[#08080a] via-[#0e0c08] to-[#08080a]" />}>
      <RoastdoorInner />
    </Suspense>
  );
}

function RoastdoorInner() {
  const searchParams = useSearchParams();
  const [screen, setScreen] = useState<Screen>('home');
  const [roast, setRoast] = useState<Roast | null>(null);
  const [roastIndex, setRoastIndex] = useState<RoastIndexEntry[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('new');
  const [generatingSuggestions, setGeneratingSuggestions] = useState(false);

  // Form fields as separate state to prevent re-renders
  const [formName, setFormName] = useState('');
  const [formCtx, setFormCtx] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formStars, setFormStars] = useState(3);
  const [formHeadline, setFormHeadline] = useState('');
  const [formPros, setFormPros] = useState('');
  const [formCons, setFormCons] = useState('');
  const [formAdvice, setFormAdvice] = useState('');

  const notify = useCallback((msg: string) => {
    setNote(msg);
    setTimeout(() => setNote(null), 2400);
  }, []);

  const clearForm = useCallback(() => {
    setFormName('');
    setFormCtx('');
    setFormCode('');
    setFormStars(3);
    setFormHeadline('');
    setFormPros('');
    setFormCons('');
    setFormAdvice('');
  }, []);

  // ─── API Calls ────────────────────────────────────────────

  const fetchRoastIndex = useCallback(async () => {
    try {
      const res = await fetch('/api/roast');
      const data = await res.json();
      if (data.index) {
        setRoastIndex(data.index);
      }
    } catch (error) {
      console.error('Failed to fetch roast index:', error);
    }
  }, []);

  const createRoast = useCallback(async () => {
    const name = formName.trim();
    const ctx = formCtx.trim();

    if (!name) {
      notify('Enter a name!');
      return;
    }

    setBusy(true);
    setScreen('generating');

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, ctx }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create roast');
      }

      setRoast(data.roast);
      clearForm();
      setScreen('created');
      fetchRoastIndex();
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Failed to create roast');
      setScreen('home');
    } finally {
      setBusy(false);
    }
  }, [formName, formCtx, notify, clearForm, fetchRoastIndex]);

  const joinRoast = useCallback(async (codeOverride?: string) => {
    const code = (codeOverride || formCode).trim().toUpperCase();

    if (!code) {
      notify('Enter a code');
      return;
    }

    setBusy(true);

    try {
      const res = await fetch(`/api/roast?code=${code}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Roast not found');
      }

      setRoast(data.roast);
      clearForm();
      setScreen('view');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'No roast found — check code');
    } finally {
      setBusy(false);
    }
  }, [formCode, notify, clearForm]);

  const submitReview = useCallback(async () => {
    if (!formHeadline.trim() || !formPros.trim() || !formCons.trim()) {
      notify('Fill headline, pros & cons');
      return;
    }

    if (!roast) return;

    setBusy(true);

    try {
      const res = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: roast.code,
          stars: formStars,
          headline: formHeadline.trim(),
          pros: formPros.trim(),
          cons: formCons.trim(),
          advice: formAdvice.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit review');
      }

      // Refresh roast data
      const roastRes = await fetch(`/api/roast?code=${roast.code}`);
      const roastData = await roastRes.json();
      if (roastData.roast) {
        setRoast(roastData.roast);
      }

      clearForm();
      setShowTemplates(false);
      setScreen('view');
      notify('Review submitted! 🔥');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Failed to submit review');
    } finally {
      setBusy(false);
    }
  }, [roast, formStars, formHeadline, formPros, formCons, formAdvice, notify, clearForm]);

  const handleReact = useCallback(async (reviewId: string, reaction: ReactionType) => {
    if (!roast) return;

    try {
      const res = await fetch('/api/react', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: roast.code,
          reviewId,
          reaction,
        }),
      });

      if (res.ok) {
        setRoast((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            reviews: prev.reviews.map((r) =>
              r.id === reviewId
                ? { ...r, reactions: { ...r.reactions, [reaction]: r.reactions[reaction] + 1 } }
                : r
            ),
          };
        });
      }
    } catch (error) {
      console.error('Failed to react:', error);
    }
  }, [roast]);

  const handleReply = useCallback(async (reviewId: string, reply: string) => {
    if (!roast) return;

    try {
      const res = await fetch('/api/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: roast.code,
          reviewId,
          reply,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit reply');
      }

      setRoast((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          reviews: prev.reviews.map((r) =>
            r.id === reviewId ? { ...r, reply } : r
          ),
        };
      });

      notify('Management has responded 💼');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Failed to submit reply');
    }
  }, [roast, notify]);

  const refreshRoast = useCallback(async () => {
    if (!roast) return;

    setBusy(true);

    try {
      const res = await fetch(`/api/roast?code=${roast.code}`);
      const data = await res.json();

      if (data.roast) {
        setRoast(data.roast);
        notify('Refreshed!');
      }
    } catch (error) {
      console.error('Failed to refresh:', error);
    } finally {
      setBusy(false);
    }
  }, [roast, notify]);

  const pickTemplate = useCallback((suggestion: Suggestion) => {
    setFormStars(suggestion.stars);
    setFormHeadline(suggestion.headline);
    setFormPros(suggestion.pros);
    setFormCons(suggestion.cons);
    setFormAdvice(suggestion.advice);
    setShowTemplates(false);
    notify('Loaded — edit or submit!');
  }, [notify]);

  const generateSuggestions = useCallback(async () => {
    if (!roast) return;

    setGeneratingSuggestions(true);

    try {
      const res = await fetch('/api/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: roast.code }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate suggestions');
      }

      setRoast((prev) => {
        if (!prev) return prev;
        return { ...prev, suggestions: data.suggestions, provider: data.provider };
      });
      setShowTemplates(true);
      notify('AI suggestions ready!');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Failed to generate suggestions');
    } finally {
      setGeneratingSuggestions(false);
    }
  }, [roast, notify]);

  const shareInvite = useCallback(() => {
    if (!roast) return;
    const url = `${window.location.origin}/r/${roast.code}`;
    const text = `🔥 Roast ${roast.name} on Roastdoor!\n\n👉 ${url}\n\nDrop an anonymous Glassdoor-style review. Be funny.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  }, [roast]);

  const copyLink = useCallback(() => {
    if (!roast) return;
    const url = `${window.location.origin}/r/${roast.code}`;
    navigator.clipboard.writeText(url).then(
      () => notify('Link copied!'),
      () => notify('Could not copy'),
    );
  }, [roast, notify]);

  // ─── Awards Logic ─────────────────────────────────────────

  const getAwards = useCallback(() => {
    if (!roast || roast.reviews.length < 3) return null;

    const reviews = [...roast.reviews];
    const used = new Set<string>();

    const pick = (sorted: Review[]): Review => {
      const found = sorted.find((r) => !used.has(r.id));
      if (found) used.add(found.id);
      return found || sorted[0];
    };

    return [
      {
        emoji: '🏆',
        title: 'Most Brutal',
        subtitle: 'Hit too close to home',
        review: pick([...reviews].sort((a, b) => a.stars - b.stars)),
      },
      {
        emoji: '🎯',
        title: 'Suspiciously Accurate',
        subtitle: 'They know too much',
        review: pick([...reviews].sort((a, b) => b.stars - a.stars)),
      },
      {
        emoji: '😴',
        title: 'Laziest Effort',
        subtitle: 'We see you, one-liner',
        review: pick(
          [...reviews].sort(
            (a, b) => a.pros.length + a.cons.length - (b.pros.length + b.cons.length)
          )
        ),
      },
    ];
  }, [roast]);

  // ─── Sorted Reviews ───────────────────────────────────────

  const getSortedReviews = useCallback(() => {
    if (!roast) return [];

    const reviews = [...roast.reviews];

    if (sortMode === 'hot') {
      return reviews.sort((a, b) => {
        const aTotal = Object.values(a.reactions).reduce((sum, n) => sum + n, 0);
        const bTotal = Object.values(b.reactions).reduce((sum, n) => sum + n, 0);
        return bTotal - aTotal;
      });
    }

    return reviews.sort((a, b) => b.ts - a.ts);
  }, [roast, sortMode]);

  // Load roast index on mount
  useEffect(() => {
    fetchRoastIndex();
  }, [fetchRoastIndex]);

  // Auto-join roast from ?code= URL parameter (e.g., from /r/[code] redirect)
  useEffect(() => {
    const code = searchParams.get('code');
    if (code) {
      joinRoast(code);
      window.history.replaceState({}, '', '/');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ═══════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════

  const reviews = getSortedReviews();
  const awards = getAwards();
  const avg = reviews.length
    ? (reviews.reduce((s, r) => s + r.stars, 0) / reviews.length).toFixed(1)
    : '—';
  const totalVotes = reviews.reduce(
    (sum, r) => sum + Object.values(r.reactions).reduce((a, b) => a + b, 0),
    0
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#08080a] via-[#0e0c08] to-[#08080a] text-warm font-sans">
      <div className="max-w-[440px] mx-auto px-3.5 pb-20">
        <Toast message={note} />

        {/* ─── HOME SCREEN ─────────────────────────────────────── */}
        {screen === 'home' && (
          <div className="animate-fade-in">
            {/* Hero */}
            <div className="text-center py-7">
              <div className="text-5xl animate-float">🔥</div>
              <h1 className="font-display text-3xl text-flame tracking-wider mt-1">ROASTDOOR</h1>
              <p className="text-warm/50 text-sm leading-relaxed mt-1.5">
                Anonymous Glassdoor-style birthday reviews
                <br />
                from people who know you too well
              </p>
              <p className="text-flame/60 text-xs italic mt-1.5">
                It&apos;s a roast, not a burn — everyone leaves smiling.
              </p>
            </div>

            {/* Create Card */}
            <div className="card">
              <div className="text-3xl">🎂</div>
              <h2 className="font-display text-lg mt-1">Start a Roast</h2>
              <p className="text-warm/50 text-xs mt-1 mb-3.5 leading-relaxed">
                Create a review page. Share the code. Sit back.
              </p>

              <label className="label">Who&apos;s getting roasted?</label>
              <input
                type="text"
                className="input"
                placeholder='e.g. "Rahul"'
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && createRoast()}
              />

              <label className="label">
                Context <span className="font-normal text-warm/30">(helps AI write funnier reviews)</span>
              </label>
              <input
                type="text"
                className="input"
                placeholder='e.g. "gym bro, always late, MBA friend"'
                value={formCtx}
                onChange={(e) => setFormCtx(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && createRoast()}
              />

              <button className="btn-primary mt-2.5" onClick={createRoast}>
                Create Roast 🔥
              </button>
            </div>

            {/* Join Card */}
            <div className="card mt-3.5">
              <div className="text-3xl">🎟</div>
              <h2 className="font-display text-lg mt-1">Join a Roast</h2>
              <p className="text-warm/50 text-xs mt-1 mb-3.5">Got a code? Jump in.</p>

              <input
                type="text"
                className="input-code"
                placeholder="NAME"
                maxLength={10}
                value={formCode}
                onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === 'Enter' && joinRoast()}
              />

              <button className="btn-secondary mt-2.5" onClick={() => joinRoast()}>
                {busy ? 'Loading…' : 'Join the Roast 🤝'}
              </button>
            </div>

            {/* Active Roasts */}
            {roastIndex.length > 0 && (
              <div className="mt-5">
                <h3 className="font-display text-sm text-warm/60 mb-3">Active Roasts</h3>
                {roastIndex.slice(0, 10).map((entry) => (
                  <div
                    key={entry.code}
                    onClick={() => joinRoast(entry.code)}
                    className="bg-white/[0.02] border border-white/5 rounded-xl p-3.5 mb-2 flex items-center justify-between cursor-pointer hover:bg-white/[0.04] transition-colors"
                  >
                    <div>
                      <div className="font-semibold text-sm">{entry.name}&apos;s Roast</div>
                      <div className="text-xs text-warm/40 font-mono">{entry.code}</div>
                    </div>
                    <span className="text-warm/30">→</span>
                  </div>
                ))}
              </div>
            )}

            {/* How It Works */}
            <div className="mt-6 text-center">
              <div className="text-[10px] text-warm/30 uppercase tracking-widest mb-3">How it works</div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { emoji: '🎂', title: 'Create', desc: 'Name + context' },
                  { emoji: '📲', title: 'Share', desc: 'Send the code' },
                  { emoji: '✍️', title: 'Roast', desc: 'AI-helped reviews' },
                ].map((step, i) => (
                  <div key={i} className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-3">
                    <div className="text-xl">{step.emoji}</div>
                    <div className="text-[10px] font-bold text-flame mt-1">{step.title}</div>
                    <div className="text-[9px] text-warm/40 mt-0.5">{step.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ─── GENERATING SCREEN ───────────────────────────────── */}
        {screen === 'generating' && (
          <div className="animate-fade-in text-center py-16">
            <div className="text-5xl animate-pulse">🤖</div>
            <h2 className="font-display text-xl text-ai mt-4">Generating Templates</h2>
            <p className="text-warm/50 text-sm mt-2 leading-relaxed max-w-xs mx-auto">
              Our AI is crafting 8 hilarious review templates for{' '}
              <span className="text-flame">{formName}</span>...
            </p>
            <p className="text-warm/30 text-xs mt-4 italic">
              This only happens once. Templates are cached forever.
            </p>
            <Spinner text="Rotating through providers..." />
          </div>
        )}

        {/* ─── CREATED SCREEN ──────────────────────────────────── */}
        {screen === 'created' && roast && (
          <div className="animate-fade-in">
            <div className="text-center py-7">
              <div className="text-5xl animate-float">🎉</div>
              <h1 className="font-display text-xl text-flame mt-2">
                {roast.name}&apos;s Roast is Live!
              </h1>
              <p className="text-warm/50 text-sm mt-1.5">Share this code with friends</p>
            </div>

            <div className="code-box">
              <div className="text-[9px] text-warm/40 uppercase tracking-widest">Roast Code</div>
              <div className="font-mono text-4xl text-gold tracking-[0.2em] mt-1.5">
                {roast.code}
              </div>
            </div>

            <button className="btn-whatsapp mt-2" onClick={shareInvite}>
              📲 Share via WhatsApp
            </button>

            <button className="btn-secondary mt-2" onClick={copyLink}>
              🔗 Copy Link
            </button>

            <button className="btn-primary mt-2.5" onClick={() => setScreen('view')}>
              View Roast Page →
            </button>

            <button
              className="btn-ghost mt-2"
              onClick={() => {
                setRoast(null);
                clearForm();
                setScreen('home');
              }}
            >
              ← Start Over
            </button>
          </div>
        )}

        {/* ─── VIEW SCREEN ─────────────────────────────────────── */}
        {screen === 'view' && roast && (
          <div className="animate-fade-in">
            <button
              className="btn-back"
              onClick={() => {
                setRoast(null);
                clearForm();
                setScreen('home');
              }}
            >
              ← Home
            </button>

            {/* Header */}
            <div className="text-center pb-4 border-b border-white/5 mb-3.5">
              <div className="text-4xl">🔥</div>
              <h1 className="font-display text-xl text-flame mt-1">{roast.name}</h1>
              <div className="text-warm/30 text-xs mt-0.5">Annual Performance Review</div>
              {roast.ctx && (
                <div className="text-warm/25 text-xs italic mt-1">&quot;{roast.ctx}&quot;</div>
              )}

              <div className="flex justify-center gap-3.5 mt-3">
                <div className="stat-box">
                  <div className="stat-number">{reviews.length}</div>
                  <div className="stat-label">Reviews</div>
                </div>
                <div className="stat-box">
                  <div className="stat-number">{avg}</div>
                  <div className="stat-label">Rating</div>
                </div>
                <div className="stat-box">
                  <div className="stat-number">{totalVotes}</div>
                  <div className="stat-label">Votes</div>
                </div>
              </div>
            </div>

            {/* Reaction Ticker */}
            <ReactionTicker reviews={reviews} />

            {/* Code Box */}
            <div className="code-box-small">
              <div className="text-[9px] text-warm/30 uppercase tracking-widest">Roast Code</div>
              <div className="font-mono text-xl text-gold tracking-[0.15em] mt-1">
                {roast.code}
              </div>
              <div className="flex gap-2 mt-2 justify-center">
                <button className="btn-whatsapp-small" onClick={shareInvite}>
                  📲 Invite
                </button>
                <button
                  className="text-xs text-warm/40 hover:text-warm/60 transition-colors bg-white/[0.04] border border-white/10 rounded-lg px-3 py-1.5"
                  onClick={copyLink}
                >
                  🔗 Copy Link
                </button>
              </div>
            </div>

            {/* Actions */}
            <button
              className="btn-primary mt-2.5"
              onClick={() => {
                setFormStars(3);
                setShowTemplates(true);
                setScreen('write');
              }}
            >
              ✍️ Write Anonymous Review
            </button>

            {awards && (
              <button className="btn-accent mt-2.5" onClick={() => setScreen('awards')}>
                🏆 View Awards
              </button>
            )}

            <button className="btn-ghost mt-2" onClick={refreshRoast}>
              {busy ? 'Refreshing…' : '🔄 Refresh Reviews'}
            </button>

            {/* Sort Toggle */}
            {reviews.length > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                <button
                  className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${
                    sortMode === 'new'
                      ? 'bg-flame/10 text-flame border border-flame/20'
                      : 'bg-white/[0.02] text-warm/40 border border-white/5'
                  }`}
                  onClick={() => setSortMode('new')}
                >
                  New
                </button>
                <button
                  className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${
                    sortMode === 'hot'
                      ? 'bg-flame/10 text-flame border border-flame/20'
                      : 'bg-white/[0.02] text-warm/40 border border-white/5'
                  }`}
                  onClick={() => setSortMode('hot')}
                >
                  🔥 Hot
                </button>
              </div>
            )}

            {/* Reviews */}
            <div className="mt-3.5">
              <h2 className="font-display text-base mb-2.5">
                Anonymous Reviews ({reviews.length})
              </h2>

              {reviews.length > 0 ? (
                reviews.map((review) => (
                  <ReviewCard
                    key={review.id}
                    review={review}
                    name={roast.name}
                    code={roast.code}
                    onReact={handleReact}
                    onReply={handleReply}
                  />
                ))
              ) : (
                <div className="text-center py-7">
                  <div className="text-4xl">✍️</div>
                  <p className="text-warm/40 mt-2 text-sm">No reviews yet — be the first!</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── WRITE SCREEN ────────────────────────────────────── */}
        {screen === 'write' && roast && (
          <div className="animate-fade-in">
            <button
              className="btn-back"
              onClick={() => {
                setShowTemplates(false);
                clearForm();
                setScreen('view');
              }}
            >
              ← Back
            </button>

            <div className="card">
              <div className="text-3xl">✍️</div>
              <h2 className="font-display text-lg mt-1">Review {roast.name}</h2>
              <p className="text-warm/50 text-xs mt-1 mb-3.5">
                Be brutal. Be funny. It&apos;s anonymous.
              </p>

              {/* AI Templates */}
              <div className="mb-4">
                {roast.suggestions.length > 0 ? (
                  <>
                    {!showTemplates ? (
                      <button
                        className="btn-ai w-full"
                        onClick={() => setShowTemplates(true)}
                      >
                        🤖 Show {roast.suggestions.length} AI Suggestions
                      </button>
                    ) : (
                      <div className="text-left">
                        <div className="bg-ai/[0.06] border border-ai/20 rounded-xl p-3 mb-3 text-center">
                          <div className="text-lg">🤖</div>
                          <div className="text-sm font-bold text-ai mt-1">
                            {roast.suggestions.length} AI Suggestions Ready
                          </div>
                          <div className="text-xs text-warm/50 mt-0.5">
                            Tap any suggestion to auto-fill your review, then edit or submit as-is
                          </div>
                        </div>
                        {roast.suggestions.map((s, i) => (
                          <SuggestionCard key={i} suggestion={s} onPick={() => pickTemplate(s)} />
                        ))}
                        <div className="flex gap-2 justify-center mt-2">
                          <button
                            className="btn-ghost text-xs !mt-0"
                            onClick={() => setShowTemplates(false)}
                          >
                            Hide suggestions
                          </button>
                        </div>
                        <div className="text-center text-[10px] text-warm/30 mt-1.5">
                          Generated by {roast.provider}
                        </div>
                      </div>
                    )}

                    {showTemplates && (
                      <div className="relative my-4">
                        <div className="absolute inset-0 flex items-center">
                          <div className="w-full border-t border-white/10" />
                        </div>
                        <div className="relative flex justify-center">
                          <span className="bg-[#0e0c08] px-3 text-xs text-warm/30 uppercase tracking-widest">
                            or write your own
                          </span>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <button
                    className="btn-ai w-full"
                    onClick={generateSuggestions}
                    disabled={generatingSuggestions}
                  >
                    {generatingSuggestions ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="animate-spin">🤖</span> Generating suggestions...
                      </span>
                    ) : (
                      '🤖 Generate AI Suggestions'
                    )}
                  </button>
                )}
              </div>

              {/* Form */}
              <label className="label">Star Rating</label>
              <StarPicker value={formStars} onChange={setFormStars} />

              <label className="label">Review Headline</label>
              <input
                type="text"
                className="input"
                placeholder='"Would not recommend to a friend"'
                value={formHeadline}
                onChange={(e) => setFormHeadline(e.target.value)}
              />

              <label className="label">Pros ✅</label>
              <textarea
                className="textarea"
                rows={3}
                placeholder="What's good about knowing them?"
                value={formPros}
                onChange={(e) => setFormPros(e.target.value)}
              />

              <label className="label">Cons ❌</label>
              <textarea
                className="textarea"
                rows={3}
                placeholder="What drives you insane?"
                value={formCons}
                onChange={(e) => setFormCons(e.target.value)}
              />

              <label className="label">
                Advice to Management 💡{' '}
                <span className="font-normal text-warm/30">(optional)</span>
              </label>
              <textarea
                className="textarea"
                rows={2}
                placeholder="What should they change?"
                value={formAdvice}
                onChange={(e) => setFormAdvice(e.target.value)}
              />

              <button className="btn-primary mt-2.5" onClick={submitReview}>
                {busy ? 'Submitting…' : '🔥 Submit Anonymously'}
              </button>
            </div>
          </div>
        )}

        {/* ─── AWARDS SCREEN ───────────────────────────────────── */}
        {screen === 'awards' && roast && awards && (
          <div className="animate-fade-in">
            <button className="btn-back" onClick={() => setScreen('view')}>
              ← Back
            </button>

            <div className="text-center py-5">
              <div className="text-5xl">🏆</div>
              <h1 className="font-display text-2xl text-gold mt-1.5">Annual Awards</h1>
              <p className="text-warm/40 text-sm mt-1">{roast.name}&apos;s Performance Review</p>
            </div>

            {awards.map((award, i) => (
              <div key={i} className="award-card">
                <div className="text-3xl">{award.emoji}</div>
                <div className="font-display text-base text-gold mt-1">{award.title}</div>
                <div className="text-warm/40 text-xs italic">{award.subtitle}</div>

                <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3.5 mt-3 text-left">
                  <div className="flex items-center gap-1.5">
                    <Stars count={award.review.stars} size={12} />
                    <span className="italic text-warm/60 text-xs">
                      &quot;{award.review.headline}&quot;
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs text-warm/50">
                    <div>✅ {award.review.pros}</div>
                    <div className="mt-1">❌ {award.review.cons}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
