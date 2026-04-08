import type {
  AppendContentInput,
  AppendContentResult,
  BookPrintMode,
  CancelOrderInput,
  CancelOrderResult,
  CreateBookInput,
  CreateBookResult,
  CreateEstimateInput,
  CreateEstimateResult,
  CreateOrderInput,
  CreateOrderResult,
  FinalizeBookInput,
  FinalizeBookResult,
  UpdateOrderShippingInput,
  UpdateOrderShippingResult,
  UploadBookPhotoInput,
  UploadBookPhotoResult,
  UpsertCoverInput,
  UpsertCoverResult,
} from '../bookprint/bookprint.types';
import type { CustomerOrderSummary } from '../customer/customer-order-summary';

export type CreateBookActionBody = CreateBookInput;

export type CreateBookActionResponse = {
  bookPrintMode: BookPrintMode;
  book: CreateBookResult;
};

export type UpsertCoverActionBody = UpsertCoverInput;

export type UpsertCoverActionResponse = {
  bookPrintMode: BookPrintMode;
  cover: UpsertCoverResult;
};

export type UploadBookPhotoActionBody = UploadBookPhotoInput;

export type UploadBookPhotoActionResponse = {
  bookPrintMode: BookPrintMode;
  photo: UploadBookPhotoResult;
};

export type AppendContentActionBody = AppendContentInput;

export type AppendContentActionResponse = {
  bookPrintMode: BookPrintMode;
  content: AppendContentResult;
};

export type FinalizeBookActionBody = FinalizeBookInput;

export type FinalizeBookActionResponse = {
  bookPrintMode: BookPrintMode;
  finalizedBook: FinalizeBookResult;
};

export type CreateEstimateActionBody = CreateEstimateInput;

export type CreateEstimateActionResponse = {
  bookPrintMode: BookPrintMode;
  estimate: CreateEstimateResult;
};

export type CreateOrderActionBody = CreateOrderInput;

export type CreateOrderActionResponse = {
  bookPrintMode: BookPrintMode;
  order: CreateOrderResult;
  customerOrder: CustomerOrderSummary;
};

export type CancelOrderActionBody = CancelOrderInput;

export type CancelOrderActionResponse = {
  bookPrintMode: BookPrintMode;
  order: CancelOrderResult;
};

export type UpdateOrderShippingActionBody = UpdateOrderShippingInput;

export type UpdateOrderShippingActionResponse = {
  bookPrintMode: BookPrintMode;
  order: UpdateOrderShippingResult;
};
