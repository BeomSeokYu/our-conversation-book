"use client";

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  MemberOrderHistoryPanel,
  Textarea,
} from "@our-conversation-book/ui";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  cancelAssemblyOrder,
  defaultShippingContact,
  updateAssemblyOrderShipping,
  type ShippingContact,
} from "../../../../../lib/sweetbook-ordering-api";
import {
  fetchAccountOrders,
  isUnauthorizedHistoryError,
  type AccountOrderItem,
} from "../../../../../lib/account-history-api";
import {
  clearMemberAccessToken,
  fetchMemberSession,
} from "../../../../../lib/account-auth-api";

type LoadState = "loading" | "ready" | "empty" | "error" | "redirecting";

const LOGIN_REDIRECT_HREF = "/account/login?next=%2Forders%2Flookup";
const ORDERS_PER_PAGE = 8;

export function OrdersLookupClient() {
  const router = useRouter();
  const [, startRedirect] = useTransition();
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [orders, setOrders] = useState<AccountOrderItem[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [editingOrder, setEditingOrder] = useState<AccountOrderItem | null>(null);
  const [shippingForm, setShippingForm] = useState<ShippingContact>(
    defaultShippingContact(),
  );
  const [isMutatingOrder, setIsMutatingOrder] = useState(false);

  useEffect(() => {
    let isActive = true;

    async function load() {
      setLoadState("loading");
      setErrorMessage(null);

      try {
        const session = await fetchMemberSession();

        if (!isActive) {
          return;
        }

        if (!session?.authenticated) {
          clearMemberAccessToken();
          setLoadState("redirecting");
          startRedirect(() => {
            router.replace(LOGIN_REDIRECT_HREF);
          });
          return;
        }

        const response = await fetchAccountOrders();

        if (!isActive) {
          return;
        }

        const sortedOrders = [...response.items].sort(
          (left, right) =>
            new Date(right.placedAt ?? right.createdAt).getTime() -
            new Date(left.placedAt ?? left.createdAt).getTime(),
        );

        setOrders(sortedOrders);
        setCurrentPage(1);
        setLoadState(sortedOrders.length > 0 ? "ready" : "empty");
      } catch (error) {
        if (!isActive) {
          return;
        }

        if (isUnauthorizedHistoryError(error)) {
          clearMemberAccessToken();
          setLoadState("redirecting");
          startRedirect(() => {
            router.replace(LOGIN_REDIRECT_HREF);
          });
          return;
        }

        setErrorMessage(
          error instanceof Error
            ? error.message
            : "주문 정보를 불러오지 못했습니다.",
        );
        setLoadState("error");
      }
    }

    void load();

    return () => {
      isActive = false;
    };
  }, [router, startRedirect]);

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(orders.length / ORDERS_PER_PAGE));

    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, orders.length]);

  function toShipping(order: AccountOrderItem): ShippingContact {
    return {
      recipientName: order.recipientName ?? "",
      recipientPhone: order.recipientPhone ?? "",
      postalCode: order.postalCode ?? "",
      address1: order.address1 ?? "",
      address2: order.address2 ?? "",
      memo: order.shippingMemo ?? "",
    };
  }

  async function handleCancelOrder(order: AccountOrderItem) {
    if (!order.canCancel) {
      return;
    }

    setIsMutatingOrder(true);
    setErrorMessage(null);

    try {
      const cancelled = await cancelAssemblyOrder({
        orderUid: order.orderUid,
        reason: "customer_requested",
      });

      setOrders((previous) =>
        previous.map((item) =>
          item.orderUid === order.orderUid
            ? {
                ...item,
                status: "cancelled",
                nextStep: "주문이 취소되었습니다.",
                rawOrderStatusCode: cancelled.order.orderStatus,
                rawOrderStatusKey: cancelled.order.orderStatusKey,
                rawOrderStatusDisplay: cancelled.order.orderStatusDisplay,
                canCancel: false,
                canPatchShipping: false,
              }
            : item,
        ),
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "주문 취소에 실패했습니다.",
      );
    } finally {
      setIsMutatingOrder(false);
    }
  }

  async function handleSaveShipping() {
    if (!editingOrder) {
      return;
    }

    setIsMutatingOrder(true);
    setErrorMessage(null);

    try {
      await updateAssemblyOrderShipping({
        orderUid: editingOrder.orderUid,
        shipping: shippingForm,
      });

      setOrders((previous) =>
        previous.map((item) =>
          item.orderUid === editingOrder.orderUid
            ? {
                ...item,
                recipientName: shippingForm.recipientName,
                recipientPhone: shippingForm.recipientPhone,
                postalCode: shippingForm.postalCode,
                address1: shippingForm.address1,
                address2: shippingForm.address2,
                shippingMemo: shippingForm.memo,
              }
            : item,
        ),
      );
      setEditingOrder(null);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "배송지 수정에 실패했습니다.",
      );
    } finally {
      setIsMutatingOrder(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(orders.length / ORDERS_PER_PAGE));
  const pageStartIndex = (currentPage - 1) * ORDERS_PER_PAGE;
  const pageEndIndex = pageStartIndex + ORDERS_PER_PAGE;
  const visibleOrders = orders.slice(pageStartIndex, pageEndIndex);
  const emptyMessage =
    loadState === "loading"
      ? "주문 목록을 불러오는 중입니다."
      : loadState === "error"
        ? (errorMessage ?? "주문 정보를 불러오지 못했습니다.")
        : "아직 확인할 주문이 없습니다.";

  return (
    <div className="flex flex-col gap-6">
      <MemberOrderHistoryPanel
        eyebrow="Order lookup"
        title="주문 확인"
        description="로그인한 계정의 주문 요청 상태와 다음 안내를 한 곳에서 확인할 수 있습니다."
        supportNote="현재 서비스는 회원 주문만 지원합니다."
        showLookupCodeColumn={false}
        showFooterNote={false}
        countLabel={
          loadState === "ready" || loadState === "empty" ? `${orders.length}건` : undefined
        }
        orders={
          loadState === "ready"
            ? visibleOrders.map((item) => ({
                orderUid: item.orderUid,
                orderNumber: item.orderNumber,
                title: item.title,
                placedAt: item.placedAt,
                status: item.status,
                rawStatusDisplay: item.rawOrderStatusDisplay,
                rawStatusCode: item.rawOrderStatusCode,
                nextStep: item.nextStep,
                canCancel: item.canCancel,
                canPatchShipping: item.canPatchShipping,
                trackingNumber: item.trackingNumber,
                actions: [
                  ...(item.canPatchShipping
                    ? [
                        {
                          label: "배송지 수정",
                          variant: "secondary" as const,
                          className:
                            "border-[rgba(0,88,188,0.14)] bg-[linear-gradient(135deg,rgba(0,88,188,0.12),rgba(125,181,255,0.08))] text-[color:var(--ui-color-primary)] hover:bg-[linear-gradient(135deg,rgba(0,88,188,0.18),rgba(125,181,255,0.12))] hover:text-[color:var(--ui-color-primary)]",
                          onClick: () => {
                            setEditingOrder(item);
                            setShippingForm(toShipping(item));
                          },
                        },
                      ]
                    : []),
                  ...(item.canCancel
                    ? [
                        {
                          label: "주문 취소",
                          onClick: () => void handleCancelOrder(item),
                          variant: "secondary" as const,
                          className:
                            "border-[rgba(159,47,33,0.16)] bg-[linear-gradient(135deg,rgba(159,47,33,0.1),rgba(217,119,6,0.08))] text-[#9f2f21] hover:bg-[linear-gradient(135deg,rgba(159,47,33,0.16),rgba(217,119,6,0.12))] hover:text-[#7b241a]",
                        },
                      ]
                    : []),
                ],
              }))
            : []
        }
        emptyMessage={emptyMessage}
      />
      {loadState === "ready" && totalPages > 1 ? (
        <section className="mx-auto flex w-full max-w-6xl flex-col gap-3 rounded-3xl border border-[rgba(193,198,215,0.2)] bg-[rgba(255,255,255,0.88)] px-4 py-4 shadow-[0_16px_40px_-24px_rgba(0,18,44,0.14)] md:flex-row md:items-center md:justify-between md:px-5">
          <p className="text-sm text-[color:var(--ui-color-muted)]">
            총 {orders.length}건 중 {pageStartIndex + 1}-{Math.min(pageEndIndex, orders.length)}건
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              className="h-9 rounded-full px-3 text-xs font-bold"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            >
              이전
            </Button>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
              <Button
                key={page}
                variant={page === currentPage ? "default" : "secondary"}
                className="h-9 min-w-9 rounded-full px-3 text-xs font-bold"
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </Button>
            ))}
            <Button
              variant="secondary"
              className="h-9 rounded-full px-3 text-xs font-bold"
              disabled={currentPage === totalPages}
              onClick={() =>
                setCurrentPage((page) => Math.min(totalPages, page + 1))
              }
            >
              다음
            </Button>
          </div>
        </section>
      ) : null}
      <Dialog
        open={editingOrder !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditingOrder(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>배송지 수정</DialogTitle>
            <DialogDescription>
              제작 확정 전 상태에서만 배송지 수정이 가능합니다.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <Input
              aria-label="받는 사람"
              value={shippingForm.recipientName}
              onChange={(event) =>
                setShippingForm((previous) => ({
                  ...previous,
                  recipientName: event.target.value,
                }))
              }
            />
            <Input
              aria-label="연락처"
              value={shippingForm.recipientPhone}
              onChange={(event) =>
                setShippingForm((previous) => ({
                  ...previous,
                  recipientPhone: event.target.value,
                }))
              }
            />
            <Input
              aria-label="우편번호"
              value={shippingForm.postalCode}
              onChange={(event) =>
                setShippingForm((previous) => ({
                  ...previous,
                  postalCode: event.target.value,
                }))
              }
            />
            <Input
              aria-label="기본 주소"
              value={shippingForm.address1}
              onChange={(event) =>
                setShippingForm((previous) => ({
                  ...previous,
                  address1: event.target.value,
                }))
              }
            />
            <Input
              aria-label="상세 주소"
              value={shippingForm.address2}
              onChange={(event) =>
                setShippingForm((previous) => ({
                  ...previous,
                  address2: event.target.value,
                }))
              }
            />
            <Textarea
              aria-label="배송 메모"
              value={shippingForm.memo}
              onChange={(event) =>
                setShippingForm((previous) => ({
                  ...previous,
                  memo: event.target.value,
                }))
              }
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setEditingOrder(null)}
                disabled={isMutatingOrder}
              >
                취소
              </Button>
              <Button
                onClick={() => void handleSaveShipping()}
                disabled={isMutatingOrder}
              >
                {isMutatingOrder ? "저장 중..." : "저장"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
