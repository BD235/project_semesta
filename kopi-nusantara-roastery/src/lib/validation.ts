import { getProductById } from './catalog';
import { isValidWhatsAppNumber } from './whatsapp';

export interface OrderFormValues {
  name: string;
  whatsapp: string;
  productId: string;
  quantity: string;
  notes: string;
}

export const orderFields = [
  'name',
  'whatsapp',
  'productId',
  'quantity',
  'notes',
] as const satisfies readonly (keyof OrderFormValues)[];

export type OrderField = (typeof orderFields)[number];
export type OrderErrors = Partial<Record<OrderField, string>>;

export interface ValidationResult {
  readonly errors: OrderErrors;
  readonly isValid: boolean;
}

export function createEmptyOrderValues(): OrderFormValues {
  return {
    name: '',
    whatsapp: '',
    productId: '',
    quantity: '',
    notes: '',
  };
}

export function validateField(field: OrderField, values: OrderFormValues): string | null {
  if (field === 'name') {
    const name = values.name.trim();

    if (name.length < 2) {
      return 'Nama minimal 2 karakter.';
    }

    if (name.length > 80) {
      return 'Nama maksimal 80 karakter.';
    }

    return null;
  }

  if (field === 'whatsapp') {
    if (values.whatsapp.trim().length === 0) {
      return 'Nomor WhatsApp wajib diisi.';
    }

    if (!isValidWhatsAppNumber(values.whatsapp)) {
      return 'Masukkan nomor WhatsApp Indonesia yang valid.';
    }

    return null;
  }

  if (field === 'productId') {
    if (values.productId.trim().length === 0) {
      return 'Pilih produk atau paket terlebih dahulu.';
    }

    if (getProductById(values.productId) === undefined) {
      return 'Produk yang dipilih tidak tersedia.';
    }

    return null;
  }

  if (field === 'quantity') {
    const quantity = values.quantity.trim();

    if (quantity.length === 0) {
      return 'Jumlah atau kebutuhan wajib diisi.';
    }

    if (quantity.length > 100) {
      return 'Jumlah maksimal 100 karakter.';
    }

    if (/^-?\d+$/.test(quantity) && Number(quantity) <= 0) {
      return 'Jumlah harus lebih dari 0.';
    }

    return null;
  }

  if (values.notes.trim().length > 500) {
    return 'Catatan maksimal 500 karakter.';
  }

  return null;
}

export function validateOrder(values: OrderFormValues): ValidationResult {
  const errors: OrderErrors = {};

  for (const field of orderFields) {
    const error = validateField(field, values);

    if (error !== null) {
      errors[field] = error;
    }
  }

  return {
    errors,
    isValid: Object.keys(errors).length === 0,
  };
}

export function getFirstInvalidField(errors: OrderErrors): OrderField | null {
  return orderFields.find((field) => errors[field] !== undefined) ?? null;
}
