import { NextResponse } from 'next/server';
import { getLLMStats, getRoastCount } from '@/lib/db';

// ═══════════════════════════════════════════════════════════
// GET /api/stats — Get usage statistics
// ═══════════════════════════════════════════════════════════

export async function GET() {
  try {
    const [llmStats, roastCount] = await Promise.all([
      getLLMStats(),
      getRoastCount(),
    ]);

    return NextResponse.json({
      llm: llmStats,
      roastCount,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
