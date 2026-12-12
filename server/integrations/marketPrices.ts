export interface MarketPricesStatus {
  name: string;
  configured: boolean;
  mode: string;
  notes: string;
}

export interface ExternalMarketPriceItem {
  id: string;
  crop: string;
  state: string;
  market: string;
  price: number;
  unit: string;
  currency: string;
  recordedDate: string;
  sourceName: string;
}

export interface MarketPriceFeedResult {
  configured: boolean;
  available: boolean;
  providerName: string | null;
  fetchedAt: string | null;
  entries: ExternalMarketPriceItem[];
  message: string;
}

function isAllowedExternalHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      host.endsWith('.local')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function getMarketPricesStatus(): MarketPricesStatus {
  const apiUrl = process.env.MARKET_PRICE_API_URL?.trim() || '';
  const configured = Boolean(apiUrl && isAllowedExternalHttpsUrl(apiUrl));

  return {
    name: 'External Market Price Feed',
    configured,
    mode: configured ? 'External Commodity API' : 'Unavailable (No Provider Connected)',
    notes: configured
      ? 'External market price API endpoint is configured.'
      : 'No external market price API is configured. Live market feeds show an honest unavailable state unless verified field entries exist.',
  };
}

export async function fetchLiveMarketPrices(filters?: {
  crop?: string;
  state?: string;
}): Promise<MarketPriceFeedResult> {
  const apiUrl = process.env.MARKET_PRICE_API_URL?.trim() || '';
  const apiKey = process.env.MARKET_PRICE_API_KEY?.trim() || '';

  if (!apiUrl || !isAllowedExternalHttpsUrl(apiUrl)) {
    return {
      configured: false,
      available: false,
      providerName: null,
      fetchedAt: null,
      entries: [],
      message:
        'Live market price provider is not configured. AgroPulse does not fabricate commodity prices. Configure MARKET_PRICE_API_URL in server secrets or publish verified field surveys via the Admin console.',
    };
  }

  try {
    const targetUrl = new URL(apiUrl);
    if (filters?.crop && filters.crop !== 'All') {
      targetUrl.searchParams.set('crop', filters.crop.slice(0, 60));
    }
    if (filters?.state && filters.state !== 'All') {
      targetUrl.searchParams.set('state', filters.state.slice(0, 60));
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const resp = await fetch(targetUrl.toString(), {
      headers: {
        Accept: 'application/json',
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!resp.ok) {
      return {
        configured: true,
        available: false,
        providerName: 'External Market Price Provider',
        fetchedAt: null,
        entries: [],
        message: `Connected market price API returned HTTP ${resp.status}.`,
      };
    }

    const payload = (await resp.json()) as {
      providerName?: string;
      entries?: Array<Partial<ExternalMarketPriceItem>>;
    };

    const entries: ExternalMarketPriceItem[] = Array.isArray(payload?.entries)
      ? payload.entries
          .filter(
            (e) =>
              typeof e.crop === 'string' &&
              typeof e.state === 'string' &&
              typeof e.market === 'string' &&
              typeof e.price === 'number' &&
              Number.isFinite(e.price)
          )
          .slice(0, 100)
          .map((e, idx) => ({
            id: typeof e.id === 'string' ? e.id : `ext_${idx}`,
            crop: String(e.crop),
            state: String(e.state),
            market: String(e.market),
            price: Number(e.price),
            unit: typeof e.unit === 'string' ? e.unit : 'unit',
            currency: typeof e.currency === 'string' ? e.currency : 'NGN',
            recordedDate: typeof e.recordedDate === 'string' ? e.recordedDate : new Date().toISOString().slice(0, 10),
            sourceName: typeof e.sourceName === 'string' ? e.sourceName : payload.providerName || 'External Market API',
          }))
      : [];

    return {
      configured: true,
      available: true,
      providerName: payload.providerName || 'External Market Price Provider',
      fetchedAt: new Date().toISOString(),
      entries,
      message: entries.length > 0 ? 'Live market prices loaded.' : 'Provider connected, no matching entries returned.',
    };
  } catch {
    return {
      configured: true,
      available: false,
      providerName: 'External Market Price Provider',
      fetchedAt: null,
      entries: [],
      message: 'Unable to reach external market price provider right now.',
    };
  }
}
