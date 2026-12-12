export interface AfricasTalkingConfig {
  apiKey: string;
  username: string;
  shortcode: string;
  senderId: string;
  environment: 'sandbox' | 'production';
}

export interface AfricasTalkingStatus {
  name: string;
  configured: boolean;
  shortcodeConfigured: boolean;
  environment: 'sandbox' | 'production';
  mode: string;
  notes: string;
}

export interface UssdCallbackPayload {
  sessionId?: unknown;
  serviceCode?: unknown;
  phoneNumber?: unknown;
  text?: unknown;
}

export interface SmsDispatchRequest {
  to: unknown;
  message: unknown;
}

export interface SmsDispatchResult {
  ok: boolean;
  configured: boolean;
  statusCode: number;
  message?: string;
  error?: string;
  providerResponse?: unknown;
}

export function getAfricasTalkingConfig(): AfricasTalkingConfig | null {
  const apiKey = process.env.AFRICASTALKING_API_KEY?.trim() || '';
  const username = process.env.AFRICASTALKING_USERNAME?.trim() || '';
  if (!apiKey || !username) {
    return null;
  }
  const envRaw = process.env.AFRICASTALKING_ENV?.trim().toLowerCase();
  const environment = envRaw === 'sandbox' ? 'sandbox' : 'production';
  return {
    apiKey,
    username,
    shortcode: process.env.AFRICASTALKING_SHORTCODE?.trim() || '',
    senderId: process.env.AFRICASTALKING_SENDER_ID?.trim() || '',
    environment,
  };
}

export function getAfricasTalkingStatus(): AfricasTalkingStatus {
  const cfg = getAfricasTalkingConfig();
  const shortcodeConfigured = Boolean(process.env.AFRICASTALKING_SHORTCODE?.trim());

  if (!cfg) {
    return {
      name: "Africa's Talking USSD & SMS",
      configured: false,
      shortcodeConfigured,
      environment: 'production',
      mode: 'Modular Adapter Ready (Not Connected)',
      notes:
        'Not configured. Add AFRICASTALKING_API_KEY, AFRICASTALKING_USERNAME, and AFRICASTALKING_SHORTCODE in server secrets to activate live USSD shortcodes and SMS alerts.',
    };
  }

  return {
    name: "Africa's Talking USSD & SMS",
    configured: true,
    shortcodeConfigured,
    environment: cfg.environment,
    mode: `Connected (${cfg.environment})`,
    notes: shortcodeConfigured
      ? 'Africa’s Talking USSD & SMS credentials and shortcode detected.'
      : 'SMS credentials configured. Add AFRICASTALKING_SHORTCODE once an approved telecom shortcode is provisioned.',
  };
}

/**
 * Pure Africa's Talking USSD webhook state machine.
 * Compliant with CON / END plain-text session responses without generating fake transactions.
 */
export function buildUssdMenuResponse(payload: UssdCallbackPayload): string {
  const rawText = typeof payload.text === 'string' ? payload.text.trim().slice(0, 120) : '';
  const steps = rawText === '' ? [] : rawText.split('*');

  if (steps.length === 0) {
    return [
      'CON Welcome to AgroPulse Advisory',
      '1. Symptom-Based Crop Check',
      '2. Weather & Spraying Tips',
      '3. Extension Officer Contact Info',
      '4. Language: English / Yoruba / Hausa / Igbo',
    ].join('\n');
  }

  if (steps[0] === '1' && steps.length === 1) {
    return [
      'CON Select Crop for Symptom Check:',
      '1. Cassava',
      '2. Maize',
      '3. Tomato / Pepper',
      '4. Cocoa',
    ].join('\n');
  }

  if (steps[0] === '1' && steps.length === 2) {
    return [
      'CON Select Main Leaf Symptom:',
      '1. Yellowing / Mosaic patterns',
      '2. Brown spots / Rings / Blight',
      '3. Holes / Insect chewing',
      '4. Wilting / Stunted growth',
    ].join('\n');
  }

  if (steps[0] === '1' && steps.length >= 3) {
    const cropMap: Record<string, string> = {
      '1': 'Cassava',
      '2': 'Maize',
      '3': 'Tomato/Pepper',
      '4': 'Cocoa',
    };
    const symMap: Record<string, string> = {
      '1': 'Yellowing or Mosaic Virus risk: Inspect for whiteflies, rogue severely infected plants, and plant resistant stems.',
      '2': 'Fungal/Blight risk: Remove lower infected leaves, avoid overhead watering, and consult your extension agent.',
      '3': 'Pest damage risk: Scout undersides of leaves early morning; check for caterpillars or beetles.',
      '4': 'Root/Wilt stress: Check soil drainage and examine stems for rot before replanting.',
    };
    const crop = cropMap[steps[1]] || 'Crop';
    const advice = symMap[steps[2]] || 'Consult your nearest agricultural extension officer.';
    return `END AgroPulse ${crop} Advisory:\n${advice}\nNote: Photos cannot be sent via USSD; visit an extension agent or the AgroPulse web app for AI leaf photo scans.`;
  }

  if (steps[0] === '2') {
    return 'END AgroPulse Climate Tip:\nAvoid foliar spraying when wind exceeds 15 km/h or rain is expected within 4 hours. Check the AgroPulse app for live local forecasts.';
  }

  if (steps[0] === '3') {
    return 'END AgroPulse Extension Desk:\nVisit your State ADP (Agricultural Development Programme) office or ask an AgroPulse community agent to submit a photo scan on your behalf.';
  }

  if (steps[0] === '4') {
    return 'END Language Support:\nFull English, Yoruba, Hausa, Igbo, and Pidgin audio guides are available on the AgroPulse mobile web app.';
  }

  return 'END Invalid selection. Dial again to start AgroPulse Advisory.';
}

/**
 * Modular Africa's Talking SMS dispatch adapter.
 * Never fabricates sent SMS confirmations when credentials are absent.
 */
export async function dispatchAfricasTalkingSms(req: SmsDispatchRequest): Promise<SmsDispatchResult> {
  const cfg = getAfricasTalkingConfig();
  if (!cfg) {
    return {
      ok: false,
      configured: false,
      statusCode: 503,
      error:
        "SMS gateway is not configured yet. Add AFRICASTALKING_API_KEY and AFRICASTALKING_USERNAME in server secrets to enable live SMS alerts.",
    };
  }

  const to = typeof req.to === 'string' ? req.to.trim() : '';
  const message = typeof req.message === 'string' ? req.message.trim() : '';

  if (!/^\+[1-9]\d{7,14}$/.test(to)) {
    return {
      ok: false,
      configured: true,
      statusCode: 400,
      error: 'Valid E.164 recipient phone number is required (for example: +2348012345678).',
    };
  }

  if (message.length < 2 || message.length > 480) {
    return {
      ok: false,
      configured: true,
      statusCode: 400,
      error: 'SMS message must be between 2 and 480 characters.',
    };
  }

  const endpoint =
    cfg.environment === 'sandbox'
      ? 'https://api.sandbox.africastalking.com/version1/messaging'
      : 'https://api.africastalking.com/version1/messaging';

  const body = new URLSearchParams({
    username: cfg.username,
    to,
    message,
    ...(cfg.senderId ? { from: cfg.senderId } : {}),
  });

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
        apiKey: cfg.apiKey,
      },
      body: body.toString(),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const data = await resp.json().catch(() => null);
    if (!resp.ok) {
      return {
        ok: false,
        configured: true,
        statusCode: resp.status,
        error: 'Upstream Africa’s Talking SMS gateway rejected the request.',
        providerResponse: data,
      };
    }

    return {
      ok: true,
      configured: true,
      statusCode: 200,
      message: 'SMS dispatched via Africa’s Talking gateway.',
      providerResponse: data,
    };
  } catch {
    return {
      ok: false,
      configured: true,
      statusCode: 502,
      error: 'Unable to reach Africa’s Talking messaging gateway.',
    };
  }
}
