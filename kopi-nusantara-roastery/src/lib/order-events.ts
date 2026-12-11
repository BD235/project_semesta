import { isProductId, type ProductId } from './catalog';

export const ORDER_SELECT_EVENT = 'kn:order-select';

export interface OrderSelectDetail {
  readonly productId: ProductId;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isOrderSelectEvent(event: Event): event is CustomEvent<OrderSelectDetail> {
  if (!(event instanceof CustomEvent)) {
    return false;
  }

  const detail: unknown = event.detail;
  return (
    isRecord(detail) &&
    typeof detail.productId === 'string' &&
    isProductId(detail.productId)
  );
}

export function publishProductSelection(productId: ProductId): void {
  document.documentElement.dataset.orderProduct = productId;
  document.dispatchEvent(
    new CustomEvent<OrderSelectDetail>(ORDER_SELECT_EVENT, {
      detail: { productId },
    }),
  );
}

export function readPendingProductSelection(): ProductId | null {
  const value = document.documentElement.dataset.orderProduct;
  delete document.documentElement.dataset.orderProduct;

  return value !== undefined && isProductId(value) ? value : null;
}

export function clearPendingProductSelection(): void {
  delete document.documentElement.dataset.orderProduct;
}
