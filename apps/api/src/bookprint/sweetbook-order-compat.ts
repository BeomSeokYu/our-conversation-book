import type {
  CustomerFacingOrderStatus,
  SweetBookOrderStatusKey,
} from './bookprint.types';

export function getSweetBookOrderStatusKey(
  orderStatus: number,
): SweetBookOrderStatusKey {
  switch (orderStatus) {
    case 20:
      return 'PAID';
    case 25:
      return 'PDF_READY';
    case 30:
      return 'CONFIRMED';
    case 40:
      return 'IN_PRODUCTION';
    case 50:
      return 'PRODUCTION_COMPLETE';
    case 60:
      return 'SHIPPED';
    case 70:
      return 'DELIVERED';
    case 80:
      return 'CANCELLED';
    case 81:
      return 'CANCELLED_REFUND';
    case 90:
      return 'ERROR';
    default:
      return 'UNKNOWN';
  }
}

export function getSweetBookOrderStatusCode(statusKey: string): number {
  switch (statusKey) {
    case 'PAID':
      return 20;
    case 'PDF_READY':
      return 25;
    case 'CONFIRMED':
      return 30;
    case 'IN_PRODUCTION':
      return 40;
    case 'PRODUCTION_COMPLETE':
      return 50;
    case 'SHIPPED':
      return 60;
    case 'DELIVERED':
      return 70;
    case 'CANCELLED':
      return 80;
    case 'CANCELLED_REFUND':
      return 81;
    case 'ERROR':
      return 90;
    default:
      return 0;
  }
}

export function getSweetBookOrderStatusDisplay(statusKey: string) {
  switch (statusKey) {
    case 'PAID':
      return '결제완료';
    case 'PDF_READY':
      return 'PDF 준비완료';
    case 'CONFIRMED':
      return '제작확정';
    case 'IN_PRODUCTION':
      return '제작중';
    case 'PRODUCTION_COMPLETE':
      return '제작완료';
    case 'SHIPPED':
      return '배송시작';
    case 'DELIVERED':
      return '배송완료';
    case 'CANCELLED':
      return '주문취소';
    case 'CANCELLED_REFUND':
      return '취소/환불';
    case 'ERROR':
      return '오류';
    default:
      return statusKey;
  }
}

export function getCustomerFacingOrderStatus(
  orderStatus: number,
): CustomerFacingOrderStatus {
  if (orderStatus >= 90) {
    return 'error';
  }

  if (orderStatus >= 80) {
    return 'cancelled';
  }

  if (orderStatus >= 70) {
    return 'delivered';
  }

  if (orderStatus >= 60) {
    return 'shipped';
  }

  if (orderStatus >= 50) {
    return 'production_complete';
  }

  if (orderStatus >= 40) {
    return 'in_production';
  }

  if (orderStatus >= 30) {
    return 'confirmed';
  }

  return 'processing';
}

export function getCustomerFacingNextStep(orderStatus: number) {
  if (orderStatus >= 90) {
    return '주문 처리 중 오류가 발생했습니다. 운영자 확인이 필요합니다.';
  }

  if (orderStatus >= 80) {
    return '주문이 취소되었습니다.';
  }

  if (orderStatus >= 70) {
    return '배송이 완료되었습니다.';
  }

  if (orderStatus >= 60) {
    return '배송이 시작되었습니다. 주문 조회에서 배송 상태를 다시 확인하세요.';
  }

  if (orderStatus >= 50) {
    return '제작이 완료되었습니다. 출고 준비를 진행합니다.';
  }

  if (orderStatus >= 40) {
    return '제작이 진행 중입니다. 완료 후 배송 단계로 넘어갑니다.';
  }

  if (orderStatus >= 30) {
    return '제작이 진행 중입니다. 주문 조회에서 다음 제작 상태를 다시 확인하세요.';
  }

  return '주문 요청이 접수되었고 제작 준비가 시작됩니다.';
}

export function toCompatibilityOrderNumber(orderUid: string) {
  return orderUid;
}

export function getOrderActionAvailability(orderStatus: number) {
  return {
    canCancel: orderStatus >= 20 && orderStatus < 40,
    canPatchShipping: orderStatus >= 20 && orderStatus < 40,
  };
}
