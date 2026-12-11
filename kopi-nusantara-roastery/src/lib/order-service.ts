import type { OrderFormValues } from './validation';

export const SIMULATED_SUBMIT_DELAY_MS = 600;

// Titik integrasi REST API: ganti simulasi ini dengan pemanggilan endpoint pesanan.
export async function submitOrder(_values: OrderFormValues): Promise<void> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, SIMULATED_SUBMIT_DELAY_MS);
  });
}
