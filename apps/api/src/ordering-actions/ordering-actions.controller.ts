import { Body, Controller, Headers, Post } from '@nestjs/common';
import { OrderingActionsService } from './ordering-actions.service';
import type {
  AppendContentActionBody,
  CancelOrderActionBody,
  CreateBookActionBody,
  CreateEstimateActionBody,
  CreateOrderActionBody,
  FinalizeBookActionBody,
  UpdateOrderShippingActionBody,
  UpsertCoverActionBody,
  UploadBookPhotoActionBody,
} from './ordering-actions.types';

@Controller('order-actions')
export class OrderingActionsController {
  constructor(
    private readonly orderingActionsService: OrderingActionsService,
  ) {}

  @Post('books')
  createBook(@Body() body: CreateBookActionBody) {
    return this.orderingActionsService.createBook(body);
  }

  @Post('books/cover')
  upsertCover(@Body() body: UpsertCoverActionBody) {
    return this.orderingActionsService.upsertCover(body);
  }

  @Post('books/photos')
  uploadPhoto(@Body() body: UploadBookPhotoActionBody) {
    return this.orderingActionsService.uploadPhoto(body);
  }

  @Post('books/contents')
  appendContent(@Body() body: AppendContentActionBody) {
    return this.orderingActionsService.appendContent(body);
  }

  @Post('books/finalize')
  finalizeBook(@Body() body: FinalizeBookActionBody) {
    return this.orderingActionsService.finalizeBook(body);
  }

  @Post('estimates')
  createEstimate(@Body() body: CreateEstimateActionBody) {
    return this.orderingActionsService.createEstimate(body);
  }

  @Post('orders')
  createOrder(
    @Body() body: CreateOrderActionBody,
    @Headers('authorization') authorization?: string,
  ) {
    return this.orderingActionsService.createOrder(body, {
      authorization,
    });
  }

  @Post('orders/cancel')
  cancelOrder(@Body() body: CancelOrderActionBody) {
    return this.orderingActionsService.cancelOrder(body);
  }

  @Post('orders/shipping')
  updateOrderShipping(@Body() body: UpdateOrderShippingActionBody) {
    return this.orderingActionsService.updateOrderShipping(body);
  }
}
