"use client";

import Link from "next/link";
import {
  BookCreationWorkflowStepper,
  CheckoutReviewPanel,
} from "@our-conversation-book/ui";
import { useEffect, useState } from "react";
import { fetchMemberSession } from "../../../../../lib/account-auth-api";
import {
  fetchBookCreationJob,
  type BookCreationJobRecord,
} from "../../../../../lib/book-creation-jobs-api";
import {
  createAssemblyEstimate,
  createAssemblyOrder,
  cancelAssemblyOrder,
  finalizeAssemblyBook,
  readLatestAssemblyRun,
  readLatestOrderRun,
  readLatestPreflightRun,
  readLatestShippingContact,
  storeLatestOrderRun,
  storeLatestPreflightRun,
  storeLatestShippingContact,
  updateAssemblyOrderShipping,
  type LatestAssemblyRun,
  type LatestOrderRun,
  type LatestPreflightRun,
  type ShippingContact,
} from "../../../../../lib/sweetbook-ordering-api";

function formatCurrency(value: number) {
  return `${value.toLocaleString("ko-KR")}원`;
}

function formatTimestamp(value: string) {
  return new Date(value).toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatShortDate(value: string) {
  return new Date(value).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

function formatDateRange(job: BookCreationJobRecord | null) {
  if (job?.preview.assemblyDraft.suggestedDateRange) {
    return job.preview.assemblyDraft.suggestedDateRange;
  }

  const start = job?.preview.parsed.dateRange.start;
  const end = job?.preview.parsed.dateRange.end;

  if (!start && !end) {
    return null;
  }

  if (start && end) {
    return `${formatShortDate(start)} - ${formatShortDate(end)}`;
  }

  return start ? formatShortDate(start) : formatShortDate(end!);
}

function validateShipping(shipping: ShippingContact) {
  if (!shipping.recipientName.trim()) {
    return "받는 사람 이름을 입력해 주세요.";
  }

  if (!shipping.recipientPhone.trim()) {
    return "연락처를 입력해 주세요.";
  }

  if (!shipping.postalCode.trim()) {
    return "우편번호를 입력해 주세요.";
  }

  if (!shipping.address1.trim()) {
    return "기본 주소를 입력해 주세요.";
  }

  return null;
}

function getShippingSignature(shipping: ShippingContact) {
  return [
    shipping.recipientName.trim(),
    shipping.recipientPhone.trim(),
    shipping.postalCode.trim(),
    shipping.address1.trim(),
    shipping.address2.trim(),
    shipping.memo.trim(),
  ].join("::");
}

export function PreflightClient({ jobId }: { jobId?: string | null }) {
  const [assemblyRun, setAssemblyRun] = useState<LatestAssemblyRun | null>(null);
  const [preflightRun, setPreflightRun] = useState<LatestPreflightRun | null>(
    null,
  );
  const [orderRun, setOrderRun] = useState<LatestOrderRun | null>(null);
  const [job, setJob] = useState<BookCreationJobRecord | null>(null);
  const [shipping, setShipping] = useState<ShippingContact>(() =>
    readLatestShippingContact(),
  );
  const [isMemberFlow, setIsMemberFlow] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOrdering, setIsOrdering] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isUpdatingShipping, setIsUpdatingShipping] = useState(false);
  const [isEditingShipping, setIsEditingShipping] = useState(false);
  const [agreedToOrder, setAgreedToOrder] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const latestAssemblyRun = readLatestAssemblyRun();
    const latestPreflightRun = readLatestPreflightRun();
    const latestOrderRun = readLatestOrderRun();

    setAssemblyRun(latestAssemblyRun);
    setPreflightRun(
      jobId && latestPreflightRun?.draftId !== jobId ? null : latestPreflightRun,
    );
    setOrderRun(jobId && latestOrderRun?.draftId !== jobId ? null : latestOrderRun);
    setShipping(readLatestShippingContact());
    void fetchMemberSession()
      .then((session) => {
        setIsMemberFlow(Boolean(session?.authenticated));
      })
      .catch(() => {
        setIsMemberFlow(false);
      });

    if (jobId) {
      void fetchBookCreationJob(jobId).then(setJob).catch(() => null);
    }
  }, [jobId]);

  useEffect(() => {
    if (!job?.result) {
      return;
    }

    setPreflightRun((previous) => {
      if (!previous) {
        return previous;
      }

      return previous.bookUid === job.result?.bookUid ? previous : null;
    });
    setOrderRun((previous) => {
      if (!previous) {
        return previous;
      }

      return previous.draftId === job.jobId ? previous : null;
    });
  }, [job]);

  const draftId = job?.jobId ?? assemblyRun?.draftId ?? jobId ?? "manual-preflight";
  const bookUid = job?.result?.bookUid ?? assemblyRun?.bookUid ?? null;
  const pageCount = job?.result?.pageCount ?? assemblyRun?.pageCount ?? null;
  const bookTitle =
    job?.result?.title ??
    job?.preview.assemblyDraft.suggestedCoverTitle ??
    "책 결과 준비 중";
  const productName = job?.product.displayName ?? "카카오톡 대화책 Standard";
  const bookSpecLabel =
    job?.result?.bookSpecName ?? assemblyRun?.bookSpecUid ?? "책 정보 준비 중";
  const dateRangeLabel = formatDateRange(job);
  const participantLabel =
    job?.preview.parsed.participantNames.length &&
      job.preview.parsed.participantNames.length > 0
      ? job.preview.parsed.participantNames.join(" · ")
      : null;
  const finalizedAt = job?.result?.finalizedAt ?? preflightRun?.finalizedAt ?? null;
  const canOrder = job?.result ? job.result.canOrder : Boolean(bookUid);
  const hasOrdered = Boolean(orderRun);
  const shippingValidationError = validateShipping(shipping);
  const shippingSignature = getShippingSignature(shipping);
  const preflightMatchesCurrentInput = Boolean(
    preflightRun &&
    preflightRun.bookUid === bookUid &&
    getShippingSignature(preflightRun.shipping) === shippingSignature,
  );
  const visiblePreflightRun = preflightMatchesCurrentInput ? preflightRun : null;
  const detailHref = job?.jobId
    ? `/drafts/${job.jobId}`
    : assemblyRun?.draftId
      ? `/drafts/${assemblyRun.draftId}`
      : "/drafts";
  const loginTarget =
    job?.jobId ?? jobId ?? assemblyRun?.draftId
      ? `/order/preflight?job=${job?.jobId ?? jobId ?? assemblyRun?.draftId}`
      : "/order/preflight";
  const memberOrderLoginHref = `/account/login?next=${encodeURIComponent(loginTarget)}`;

  useEffect(() => {
    if (hasOrdered || !bookUid || !canOrder || shippingValidationError) {
      return;
    }

    if (visiblePreflightRun) {
      return;
    }

    const activeBookUid = bookUid;
    const activeDraftId = draftId;
    const activeFinalizedAt = finalizedAt;
    const activePageCount = pageCount;
    const activeShipping = shipping;
    let cancelled = false;

    const timeoutId = window.setTimeout(() => {
      async function loadPreflight() {
        setIsSubmitting(true);
        setErrorMessage(null);

        try {
          const finalized = activeFinalizedAt
            ? {
              finalizedBook: {
                bookUid: activeBookUid,
                pageCount: activePageCount ?? 0,
                finalizedAt: activeFinalizedAt,
              },
            }
            : await finalizeAssemblyBook({
              bookUid: activeBookUid,
            });
          const estimated = await createAssemblyEstimate({
            bookUid: activeBookUid,
            quantity: 1,
            shipping: activeShipping,
          });
          const latestRun: LatestPreflightRun = {
            draftId: activeDraftId,
            bookUid: activeBookUid,
            pageCount: finalized.finalizedBook.pageCount,
            finalizedAt: finalized.finalizedBook.finalizedAt,
            productAmount: estimated.estimate.productAmount,
            packagingFee: estimated.estimate.packagingFee,
            totalAmount: estimated.estimate.totalAmount,
            paidCreditAmount: estimated.estimate.paidCreditAmount,
            creditBalance: estimated.estimate.creditBalance,
            shippingFee: estimated.estimate.shippingFee,
            creditSufficient: estimated.estimate.creditSufficient,
            currency: estimated.estimate.currency,
            shipping: activeShipping,
            executedAt: new Date().toISOString(),
          };

          if (cancelled) {
            return;
          }

          storeLatestShippingContact(activeShipping);
          storeLatestPreflightRun(latestRun);
          setPreflightRun(latestRun);
        } catch (error) {
          if (cancelled) {
            return;
          }

          setErrorMessage(
            error instanceof Error
              ? error.message
              : "주문 전 확인 정보를 준비하지 못했습니다.",
          );
        } finally {
          if (!cancelled) {
            setIsSubmitting(false);
          }
        }
      }

      void loadPreflight();
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [
    bookUid,
    canOrder,
    draftId,
    finalizedAt,
    hasOrdered,
    pageCount,
    shipping,
    shippingValidationError,
    shippingSignature,
    visiblePreflightRun,
  ]);

  async function handleCreateOrder() {
    if (!visiblePreflightRun || !bookUid) {
      setErrorMessage("배송지 입력이 완료되면 주문 금액을 자동으로 불러옵니다.");
      return;
    }

    if (!agreedToOrder) {
      setErrorMessage("주문 진행 동의에 체크해 주세요.");
      return;
    }

    setIsOrdering(true);
    setErrorMessage(null);

    try {
      const ordered = await createAssemblyOrder({
        bookUid,
        quantity: 1,
        shipping: visiblePreflightRun.shipping,
      });
      const latestRun: LatestOrderRun = {
        draftId,
        orderUid: ordered.order.orderUid,
        orderNumber: ordered.order.orderNumber,
        status: ordered.order.status,
        rawOrderStatusCode: ordered.order.rawOrderStatusCode,
        rawOrderStatusKey: ordered.order.rawOrderStatusKey,
        rawOrderStatusDisplay: ordered.order.rawOrderStatusDisplay,
        nextStep: ordered.order.nextStep,
        canCancel: ordered.order.canCancel,
        canPatchShipping: ordered.order.canPatchShipping,
        trackingNumber: ordered.order.trackingNumber,
        trackingCarrier: ordered.order.trackingCarrier,
        createdAt: ordered.order.orderedAt,
        totalAmount: ordered.order.totalAmount,
        paidCreditAmount: ordered.order.paidCreditAmount,
        shipping: {
          recipientName: ordered.order.recipientName,
          recipientPhone: ordered.order.recipientPhone,
          postalCode: ordered.order.postalCode,
          address1: ordered.order.address1,
          address2: ordered.order.address2 ?? "",
          memo: ordered.order.shippingMemo ?? "",
        },
        executedAt: new Date().toISOString(),
      };

      storeLatestShippingContact(latestRun.shipping);
      storeLatestOrderRun(latestRun);
      setOrderRun(latestRun);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "주문 생성에 실패했습니다.",
      );
    } finally {
      setIsOrdering(false);
    }
  }

  async function handleCancelOrder() {
    if (!orderRun?.canCancel) {
      setErrorMessage("현재 주문 상태에서는 취소할 수 없습니다.");
      return;
    }

    setIsCancelling(true);
    setErrorMessage(null);

    try {
      const cancelled = await cancelAssemblyOrder({
        orderUid: orderRun.orderUid,
        reason: "customer_requested",
      });

      setOrderRun((previous) =>
        previous
          ? {
            ...previous,
            status: "cancelled",
            rawOrderStatusCode: cancelled.order.orderStatus,
            rawOrderStatusKey: cancelled.order.orderStatusKey,
            rawOrderStatusDisplay: cancelled.order.orderStatusDisplay,
            nextStep: "주문이 취소되었습니다.",
            canCancel: false,
            canPatchShipping: false,
          }
          : previous,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "주문 취소에 실패했습니다.",
      );
    } finally {
      setIsCancelling(false);
    }
  }

  async function handleUpdateShipping() {
    if (!orderRun?.canPatchShipping) {
      setErrorMessage("현재 주문 상태에서는 배송지 수정이 불가능합니다.");
      return;
    }

    const validationError = validateShipping(shipping);

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsUpdatingShipping(true);
    setErrorMessage(null);

    try {
      await updateAssemblyOrderShipping({
        orderUid: orderRun.orderUid,
        shipping,
      });

      const nextRun = {
        ...orderRun,
        shipping,
      };
      storeLatestShippingContact(shipping);
      storeLatestOrderRun(nextRun);
      setOrderRun(nextRun);
      setIsEditingShipping(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "배송지 수정에 실패했습니다.",
      );
    } finally {
      setIsUpdatingShipping(false);
    }
  }

  const bookDetails = [
    {
      label: "총 페이지 수",
      value: pageCount ? `${pageCount}페이지` : "아직 준비되지 않음",
    },
    {
      label: "판형",
      value: bookSpecLabel,
    },
    {
      label: "대화 기간",
      value: dateRangeLabel ?? "분석 후 표시됩니다.",
    },
    {
      label: "참여자",
      value: participantLabel || "대화 파일에서 자동 인식",
    },
    {
      label: "메시지 수",
      value:
        job?.preview.parsed.messageCount != null
          ? `${job.preview.parsed.messageCount.toLocaleString("ko-KR")}개`
          : "집계 중",
    },
    {
      label: "상태",
      value:
        job?.status === "processing"
          ? "책 만들기 진행 중"
          : finalizedAt
            ? `최종화 완료 · ${formatTimestamp(finalizedAt)}`
            : bookUid
              ? shippingValidationError
                ? "배송지 입력 후 주문 금액 자동 확인"
                : isSubmitting
                  ? "주문 금액 확인 중"
                  : "주문 금액 자동 확인 중"
              : "먼저 책 만들기를 끝내 주세요.",
      detail:
        job?.preview.assemblyDraft.pagePlan.length != null
          ? `페이지 계획 ${job.preview.assemblyDraft.pagePlan.length}개 블록`
          : undefined,
    },
  ];

  const amountItems = visiblePreflightRun
    ? [
      {
        label: "상품 금액",
        value: formatCurrency(
          visiblePreflightRun.productAmount ??
          Math.max(
            visiblePreflightRun.totalAmount - visiblePreflightRun.shippingFee,
            0,
          ),
        ),
      },
      ...((visiblePreflightRun.packagingFee ?? 0) > 0
        ? [
          {
            label: "패키징 비용",
            value: formatCurrency(visiblePreflightRun.packagingFee ?? 0),
          },
        ]
        : []),
      {
        label: "배송비",
        value: formatCurrency(visiblePreflightRun.shippingFee),
      },
    ]
    : [
      {
        label: "상품 금액",
        value: shippingValidationError
          ? "배송지 입력 후 자동 표시"
          : isSubmitting
            ? "불러오는 중..."
            : "자동 확인 대기 중",
        tone: "muted" as const,
      },
      {
        label: "배송비",
        value: shippingValidationError
          ? "배송지 입력 후 자동 표시"
          : isSubmitting
            ? "불러오는 중..."
            : "자동 확인 대기 중",
        tone: "muted" as const,
      },
    ];

  return (
    <div>
      <BookCreationWorkflowStepper currentStep={orderRun ? 5 : 4} />
      <div className="mt-12 space-y-6">
        {errorMessage ? (
          <p
            className="rounded-[1.25rem] border border-[rgba(192,57,43,0.2)] bg-[rgba(192,57,43,0.08)] px-4 py-3 text-sm text-[#9f2f21]"
            role="alert"
          >
            {errorMessage}
          </p>
        ) : null}

        {!canOrder && job?.result ? (
          <p className="rounded-[1.25rem] border border-[rgba(217,119,6,0.18)] bg-[rgba(217,119,6,0.08)] px-4 py-3 text-sm leading-6 text-[#b45309]">
            현재 페이지 수는 {job.result.pageCount}페이지입니다. 이 판형은 최소{" "}
            {job.result.minimumPageCount}페이지가 필요합니다. 대화를 더 업로드한 뒤
            다시 시도해 주세요.
          </p>
        ) : null}
        {!isMemberFlow ? (
          <div className="rounded-[1.25rem] border border-[rgba(0,88,188,0.16)] bg-[rgba(0,88,188,0.06)] px-4 py-3 text-sm leading-6 text-[color:var(--ui-color-foreground)]">
            비회원은 이 화면에서 배송지와 예상 금액까지 확인할 수 있습니다. 실제 주문 요청은 로그인 후 같은 초안으로 이어지며, 로그인 화면에서 데모 계정으로 바로 들어갈 수 있습니다.{" "}
            <Link
              href={memberOrderLoginHref}
              className="font-semibold text-[color:var(--ui-color-primary)] underline underline-offset-4"
            >
              로그인하러 가기
            </Link>
          </div>
        ) : null}

        <CheckoutReviewPanel
          title="주문 내용 확인"
          description={`${productName} 상품의 책 사양과 배송 정보를 마지막으로 확인해 주세요. 이 버전은 sandbox 주문 요청만 연결하며, 실결제는 포함하지 않습니다.`}
          bookBadge={`${productName} · ${bookSpecLabel}`}
          bookTitle={bookTitle}
          bookSubtitle={
            dateRangeLabel ??
            "카카오톡 대화에서 정리한 날짜 범위를 기준으로 책을 구성합니다."
          }
          bookDetails={bookDetails}
          editAction={{
            label: "책 상태 보기",
            href: detailHref,
            variant: "ghost",
          }}
          shipping={shipping}
          onShippingChange={
            hasOrdered
              ? undefined
              : (field, value) =>
                setShipping((previous) => {
                  const nextShipping = {
                    ...previous,
                    [field]: value,
                  };

                  storeLatestShippingContact(nextShipping);
                  return nextShipping;
                })
          }
          shippingDisabled={hasOrdered && !isEditingShipping}
          amountItems={amountItems}
          totalAmount={
            visiblePreflightRun
              ? formatCurrency(visiblePreflightRun.totalAmount)
              : shippingValidationError
                ? "배송지 입력 후 자동 표시"
                : isSubmitting
                  ? "불러오는 중..."
                  : "자동 확인 대기 중"
          }
          agreementLabel={
            isMemberFlow
              ? "주문 내용 및 개인정보 제3자 제공에 동의하며 주문 요청을 접수합니다. (필수)"
              : undefined
          }
          agreed={isMemberFlow ? (hasOrdered ? true : agreedToOrder) : false}
          onAgreementChange={
            isMemberFlow && !hasOrdered ? setAgreedToOrder : undefined
          }
          actionNotice={
            isMemberFlow
              ? "이 단계에서 책 내용이 확정됩니다. 확정 후에는 페이지 내용 수정이 불가능하며, 배송지 수정과 주문 취소는 업체 주문 상태가 제작 확정 전일 때만 가능합니다."
              : "현재는 비회원 미리보기 단계입니다. 배송지와 예상 금액을 확인한 뒤 로그인하면 같은 초안으로 주문 요청을 이어갈 수 있습니다."
          }
          orderAction={
            orderRun
              ? undefined
              : isMemberFlow
                ? {
                  label: isOrdering ? "주문 요청 접수 중..." : "주문 요청 접수",
                  onClick: handleCreateOrder,
                  disabled:
                    isOrdering ||
                    isSubmitting ||
                    !visiblePreflightRun ||
                    !agreedToOrder,
                }
                : {
                  label: "로그인 후 주문 요청하기",
                  href: memberOrderLoginHref,
                }
          }
          banner={
            orderRun
              ? {
                eyebrow: "주문 완료",
                title: "주문 요청이 접수되었습니다.",
                description: (
                  <div className="space-y-4">
                    <div className="inline-flex max-w-full items-center rounded-full border border-[rgba(22,163,74,0.16)] bg-white/78 px-3 py-1.5 text-sm font-semibold text-[color:var(--ui-color-foreground)] shadow-[0_10px_24px_-18px_rgba(15,23,42,0.3)]">
                      <span className="shrink-0 text-[color:var(--ui-color-muted)]">
                        주문번호
                      </span>
                      <span className="ml-2 truncate font-mono text-[color:var(--ui-color-primary)]">
                        {orderRun.orderNumber}
                      </span>
                    </div>
                    <p>
                      주문 조회에서 상세 내역 확인 가능합니다.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <span className="inline-flex items-center rounded-full bg-white/72 px-3 py-1 text-xs font-semibold text-[color:var(--ui-color-foreground)]">
                        로그인 상태에서 주문 추적 가능
                      </span>
                      {orderRun.canCancel ? (
                        <span className="inline-flex items-center rounded-full bg-white/72 px-3 py-1 text-xs font-semibold text-[color:var(--ui-color-foreground)]">
                          주문 취소 가능
                        </span>
                      ) : null}
                      {orderRun.canPatchShipping ? (
                        <span className="inline-flex items-center rounded-full bg-white/72 px-3 py-1 text-xs font-semibold text-[color:var(--ui-color-foreground)]">
                          배송지 수정 가능
                        </span>
                      ) : null}
                    </div>
                  </div>
                ),
                tone: "success",
                primaryAction: {
                  label: isMemberFlow ? "내 주문으로 이동" : "주문 조회로 이동",
                  href: "/orders/lookup",
                },
              }
              : undefined
          }
          note={
            visiblePreflightRun
              ? isMemberFlow
                ? "책 내용은 이 화면에서 확정되고, 주문 요청 접수 후에는 배송/제작 상태 추적과 상태 허용 범위 내 수정만 가능합니다."
                : "비회원은 배송지와 예상 금액 확인까지만 진행할 수 있으며, 주문 요청은 로그인 후 이어집니다."
              : shippingValidationError
                ? "배송지 입력이 완료되면 주문 금액을 자동으로 불러옵니다."
                : "주문 금액을 자동으로 불러오는 중입니다."
          }
        />
        {orderRun ? (
          <div className="flex flex-wrap gap-3">
            {orderRun.canPatchShipping ? (
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-[var(--ui-radius-pill)] border border-[rgba(0,88,188,0.18)] px-5 py-2.5 text-sm font-semibold text-[color:var(--ui-color-primary)]"
                onClick={
                  isEditingShipping
                    ? handleUpdateShipping
                    : () => setIsEditingShipping(true)
                }
                disabled={isUpdatingShipping}
              >
                {isEditingShipping
                  ? isUpdatingShipping
                    ? "배송지 수정 저장 중..."
                    : "배송지 수정 저장"
                  : "배송지 수정"}
              </button>
            ) : null}
            {isEditingShipping ? (
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-[var(--ui-radius-pill)] border border-[rgba(95,109,105,0.18)] px-5 py-2.5 text-sm font-semibold text-[color:var(--ui-color-muted)]"
                onClick={() => {
                  setShipping(orderRun.shipping);
                  setIsEditingShipping(false);
                }}
              >
                수정 취소
              </button>
            ) : null}
            {orderRun.canCancel ? (
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-[var(--ui-radius-pill)] border border-[rgba(187,90,60,0.18)] px-5 py-2.5 text-sm font-semibold text-[#9f2f21]"
                onClick={handleCancelOrder}
                disabled={isCancelling}
              >
                {isCancelling ? "주문 취소 중..." : "주문 취소"}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
