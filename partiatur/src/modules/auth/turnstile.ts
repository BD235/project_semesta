/**
 * Validasi Server-Side Cloudflare Turnstile (R10)
 * Endpoint resmi: https://challenges.cloudflare.com/turnstile/v0/siteverify
 */

export interface TurnstileVerificationResult {
  success: boolean;
  errorCodes?: string[];
  challengeTs?: string;
  hostname?: string;
}

export async function verifyTurnstileToken(
  token: string,
  secretKey: string,
  remoteIp?: string | null
): Promise<TurnstileVerificationResult> {
  // NOTE: Development bypass removed. Caller must provide a valid TURNSTILE secret.

  // Jika tanpa token diinput
  if (!token) {
    return { success: false, errorCodes: ['missing-input-response'] };
  }

  try {
    const formData = new URLSearchParams();
    formData.append('secret', secretKey);
    formData.append('response', token);
    if (remoteIp) {
      formData.append('remoteip', remoteIp);
    }

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    const data = (await res.json()) as {
      success: boolean;
      'error-codes'?: string[];
      challenge_ts?: string;
      hostname?: string;
    };

    return {
      success: Boolean(data.success),
      errorCodes: data['error-codes'],
      challengeTs: data.challenge_ts,
      hostname: data.hostname,
    };
  } catch (error) {
    console.error('Turnstile validation error:', error);
    return {
      success: false,
      errorCodes: ['internal-error'],
    };
  }
}
