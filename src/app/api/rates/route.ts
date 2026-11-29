import { NextResponse } from 'next/server';
import { fetchRates } from '@/features/currency/api';

export async function GET() {
  try {
    const data = await fetchRates();
    // Save to localStorage via client-side postMessage would be ideal,
    // but we return the data for client to store
    return NextResponse.json(data);
  } catch (error) {
    console.error('[Travalo] Rate fetch failed:', error);
    return NextResponse.json(
      { error: 'Failed to fetch rates' },
      { status: 500 }
    );
  }
}