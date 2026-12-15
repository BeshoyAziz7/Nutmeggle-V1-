import { supabase } from '@/lib/supabase';

let offsetMs = 0;
let pending: Promise<void> | null = null;

export function serverNow(): number {
  return Date.now() + offsetMs;
}

export async function refreshServerTime(): Promise<void> {
  if (!pending) {
    pending = (async () => {
      try {
        const measured = await measureOffset();
        if (measured !== null) {
          offsetMs = measured;
        }
      } catch {}
    })();
  }

  const task = pending;
  try {
    await task;
  } finally {
    if (pending === task) {
      pending = null;
    }
  }
}

const SAMPLE_COUNT = 3;

type OffsetSample = {
  rtt: number;
  offset: number;
};

async function measureOffset(): Promise<number | null> {
  let best: OffsetSample | null = null;

  for (let sample = 0; sample < SAMPLE_COUNT; sample += 1) {
    const before = Date.now();
    const { data, error } = await supabase.rpc('server_now');
    const after = Date.now();

    if (error) {
      break;
    }
    if (typeof data !== 'string') {
      continue;
    }

    const serverMs = Date.parse(data);
    if (!Number.isFinite(serverMs)) {
      continue;
    }

    const rtt = after - before;
    if (!best || rtt < best.rtt) {
      best = { rtt, offset: serverMs - (before + after) / 2 };
    }
  }

  return best?.offset ?? null;
}
