/* eslint-disable @next/next/no-img-element */

"use client";

import {
  Badge,
  Button,
  Checkbox,
  Input,
  Textarea,
} from "@our-conversation-book/ui";
import { startTransition, useState } from "react";
import { readLatestUploadSelection } from "../../../lib/assembly-upload-storage";
import type {
  DraftDetail,
  DraftEditableField,
  DraftEditorState,
  DraftRouteMockState,
} from "../../../lib/draft-review-api";
import {
  buildDraftRecompositionRequest,
  getDraftRecompositionSuggestion,
} from "../../../lib/draft-review-api";
import {
  DraftFieldSection,
  DraftFieldStatusBadge,
  DraftPageActions,
  DraftPageIntro,
} from "./draft-review-shell";
import { DraftPagePlanWorkspace } from "./draft-page-plan-workspace";
import { SweetBookAssemblyRunPanel } from "./sweetbook-assembly-run-panel";

const EDITABLE_FIELD_LABELS: Record<DraftEditableField, string> = {
  coverTitle: "표지 제목",
  dateRange: "날짜 범위",
  heroPhoto: "대표 사진",
  contentTemplate: "안쪽 페이지 구성",
  finalization: "주문 전 확인 메모",
};

function countEditedFields(userEdited: DraftEditorState["userEdited"]) {
  return Object.values(userEdited).filter(Boolean).length;
}

export function DraftDetailEditorClient({
  draft,
  mockState,
}: {
  draft: DraftDetail;
  mockState: DraftRouteMockState;
}) {
  const latestUploadSelection =
    draft.owner === "guest" ? readLatestUploadSelection() : null;
  const assemblyDescription =
    draft.owner === "guest"
      ? "업로드한 대화와 사진을 바탕으로 표지, 대표 사진, 안쪽 페이지 구성을 다시 확인하는 단계입니다. 주문 전 확인으로 넘어가기 전에 핵심 정보만 한 화면에서 점검할 수 있습니다."
      : "저장된 책 만들기 예시를 다시 열어 SweetBook cover/photos/contents/finalization 흐름을 확인하는 화면입니다. 직접 고른 항목은 다시 반영해도 그대로 유지됩니다.";
  const [draftState, setDraftState] = useState<DraftEditorState>(() => ({
    coverTitle: latestUploadSelection?.suggestedCoverTitle ?? draft.cover.title,
    dateRange:
      latestUploadSelection?.suggestedDateRange ?? draft.cover.dateRange,
    heroPhotoLabel:
      latestUploadSelection?.suggestedHeroPhotoLabel ?? draft.photo.label,
    contentTemplate:
      latestUploadSelection?.suggestedContentTemplate ??
      draft.contentTemplate.value,
    finalizationReady: draft.finalization.value,
    finalizationNote:
      latestUploadSelection?.suggestedFinalizationNote ??
      draft.finalization.note,
    userEdited: { ...draft.userEdited },
  }));
  const [lastRecompositionSummary, setLastRecompositionSummary] = useState<{
    request: ReturnType<typeof buildDraftRecompositionRequest>;
    preserved: DraftEditableField[];
    refreshed: DraftEditableField[];
  } | null>(null);
  const [finalizationNoteEdited, setFinalizationNoteEdited] = useState(false);
  const [uploadPreviewSummary] = useState<string | null>(() =>
    latestUploadSelection?.txtFileName
      ? `${latestUploadSelection.txtFileName} · ${
          latestUploadSelection.parsedFormat?.toUpperCase() ?? "TXT"
        } · 메시지 ${latestUploadSelection.messageCount}개`
      : null,
  );

  const editedCount = countEditedFields(draftState.userEdited);
  const totalFields = Object.keys(draftState.userEdited).length;
  const currentTemplate =
    draft.contentTemplate.options.find(
      (option) => option.value === draftState.contentTemplate,
    ) ?? draft.contentTemplate.options[0];
  const uploadContentPreview =
    latestUploadSelection?.suggestedContentTitle &&
    latestUploadSelection?.suggestedContentBody
      ? {
          date: latestUploadSelection.suggestedContentDate,
          title: latestUploadSelection.suggestedContentTitle,
          body: latestUploadSelection.suggestedContentBody,
          episodes: latestUploadSelection.episodesPreview,
          contentPlan: latestUploadSelection.contentPlan,
          pagePlan: latestUploadSelection.pagePlan,
        }
      : null;
  const pageGap = Math.max(
    draft.sweetBook.pageMin - draft.sweetBook.currentPageCount,
    0,
  );

  function updateDraftState(
    field: DraftEditableField,
    updater: (previous: DraftEditorState) => DraftEditorState,
  ) {
    setDraftState((previous) => {
      const next = updater(previous);

      if (next.userEdited[field]) {
        return next;
      }

      return {
        ...next,
        userEdited: {
          ...next.userEdited,
          [field]: true,
        },
      };
    });
  }

  function recomputeAssemblyPlan() {
    const suggestion = getDraftRecompositionSuggestion(draft.id);

    if (!suggestion) {
      return;
    }

    const request = buildDraftRecompositionRequest(draft.id);
    const preserved = (
      Object.entries(draftState.userEdited) as Array<
        [DraftEditableField, boolean]
      >
    )
      .filter(([, edited]) => edited)
      .map(([field]) => field);
    const refreshed = (
      Object.entries(draftState.userEdited) as Array<
        [DraftEditableField, boolean]
      >
    )
      .filter(([, edited]) => !edited)
      .map(([field]) => field);

    startTransition(() => {
      setLastRecompositionSummary({
        request,
        preserved,
        refreshed,
      });
      setDraftState((previous) => ({
        ...previous,
        coverTitle: previous.userEdited.coverTitle
          ? previous.coverTitle
          : suggestion.coverTitle,
        dateRange: previous.userEdited.dateRange
          ? previous.dateRange
          : suggestion.dateRange,
        heroPhotoLabel: previous.userEdited.heroPhoto
          ? previous.heroPhotoLabel
          : suggestion.heroPhotoLabel,
        contentTemplate: previous.userEdited.contentTemplate
          ? previous.contentTemplate
          : suggestion.contentTemplate,
        finalizationReady: previous.userEdited.finalization
          ? previous.finalizationReady
          : suggestion.finalizationReady,
        finalizationNote:
          previous.userEdited.finalization || finalizationNoteEdited
            ? previous.finalizationNote
            : suggestion.finalizationNote,
        userEdited: { ...previous.userEdited },
      }));
    });
  }

  return (
    <>
      <DraftPageIntro
        eyebrow={
          draft.owner === "guest" ? "새 책 만들기" : "저장된 책"
        }
        title={draftState.coverTitle}
        description={assemblyDescription}
        badgeLabel={
          mockState !== "ready"
            ? `상태: ${mockState}`
            : draft.status === "ready"
              ? "주문 전 확인 가능"
              : "책 만드는 중"
        }
        badgeClassName={
          draft.status === "ready"
            ? "border border-transparent bg-[rgba(29,77,71,0.12)] text-[#1d4d47]"
            : undefined
        }
        metrics={[
          {
            label: "현재 단계",
            value:
              draft.status === "ready"
                ? "주문 전 확인 직전"
                : "표지와 안쪽 페이지 확인",
            detail:
              draft.status === "ready"
                ? "견적과 주문으로 바로 이어질 수 있는 상태입니다."
                : "남은 페이지와 divider/publish 포함 여부를 검토 중입니다.",
          },
          {
            label: "페이지 현황",
            value: `${draft.sweetBook.currentPageCount}페이지 / 최소 ${draft.sweetBook.pageMin}페이지`,
            detail:
              pageGap > 0
                ? `최종화까지 ${pageGap}페이지가 더 필요합니다.`
                : "최종화 최소 규칙을 만족했습니다.",
          },
          {
            label: "판형·테마",
            value: `${draft.sweetBook.bookSpecName} · ${draft.sweetBook.theme}`,
            detail: `${draft.sweetBook.bookSpecUid} / ${draft.sweetBook.pageRule}`,
          },
          {
            label: "직접 조정",
            value: `${editedCount}개 항목 조정`,
            detail: "직접 고른 항목은 추천 다시 반영 이후에도 우선 유지됩니다.",
          },
          ...(uploadPreviewSummary
            ? [
                {
                  label: "업로드 preview",
                  value: uploadPreviewSummary,
                  detail:
                    "upload 화면의 추천값을 현재 책 만들기 초깃값에 반영했습니다.",
                },
              ]
            : []),
        ]}
        actions={
          <>
            <DraftPageActions
              primaryHref="/order/preflight"
              primaryLabel="주문 전 확인"
              secondaryHref="/drafts"
              secondaryLabel="책 상태 목록"
            />
            <Button onClick={recomputeAssemblyPlan}>추천 다시 반영</Button>
          </>
        }
      />

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="xl:col-span-2">
          <DraftPagePlanWorkspace
            draft={draft}
            uploadSelection={latestUploadSelection}
          />
        </div>
      </section>

      <section className="rounded-[2rem] border border-white/60 bg-white p-6 shadow-[var(--shadow)]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge
                variant={draft.status === "ready" ? "success" : "secondary"}
              >
                {draft.status === "ready" ? "주문 전 확인 가능" : "만드는 중"}
              </Badge>
              <Badge variant="outline">{currentTemplate.label}</Badge>
              <Badge variant={editedCount > 0 ? "success" : "secondary"}>
                {editedCount} / {totalFields}개 항목 조정
              </Badge>
            </div>
            <div className="space-y-3">
              <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[color:var(--foreground)]">
                SweetBook 책 만들기 기준
              </h2>
              <p className="max-w-3xl text-sm leading-7 text-[color:var(--muted)]">
                이 화면은 자유 편집기가 아니라 `cover`, `photos`, `contents`,
                `finalization` 순서에 맞춰 어떤 값을 확인해야 하는지 점검하는
                책 만들기 화면입니다.
              </p>
            </div>
          </div>
          <div className="space-y-3 rounded-[1.5rem] bg-white/72 p-4 lg:max-w-[30rem]">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
              만들기 메모
            </p>
            <ul className="space-y-2 rounded-[1rem] border border-[rgba(30,42,40,0.08)] bg-white/80 px-4 py-4 text-sm leading-6 text-[color:var(--foreground)]">
              <li>
                표지는 `{draft.sweetBook.coverTemplateUid}`와
                `frontPhoto/backPhoto/dateRange/spineTitle` 조합으로 생성합니다.
              </li>
              <li>
                현재 선택 템플릿은 `{currentTemplate.templateUid}`이며
                파라미터는 `{currentTemplate.parameterPreview}` 입니다.
              </li>
              <li>
                최종화 전에는 `{draft.sweetBook.pageRule}` 규칙을 만족해야
                합니다.
              </li>
            </ul>
            {lastRecompositionSummary ? (
              <div className="space-y-2 text-sm leading-6 text-[color:var(--muted)]">
                <p>
                  방금 추천을 다시 반영했습니다. 직접 고른 항목은 그대로 두고
                  나머지 추천만 새로 불러왔습니다.
                </p>
                <p>
                  유지한 항목:{" "}
                  {lastRecompositionSummary.preserved.length > 0
                    ? lastRecompositionSummary.preserved
                        .map((field) => EDITABLE_FIELD_LABELS[field])
                        .join(", ")
                    : "없음"}
                </p>
                <p>
                  새로 반영한 항목:{" "}
                  {lastRecompositionSummary.refreshed
                    .map((field) => EDITABLE_FIELD_LABELS[field])
                    .join(", ")}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <DraftFieldSection
          id="draft-cover-section"
          eyebrow="Cover"
          title="표지 파라미터"
          badge={
            <DraftFieldStatusBadge edited={draftState.userEdited.coverTitle} />
          }
          description="SweetBook cover 템플릿에 들어갈 제목과 날짜 범위를 점검합니다."
        >
          <div className="space-y-2">
            <label
              htmlFor="draft-cover-title"
              className="text-sm font-semibold text-[color:var(--muted)]"
            >
              표지 제목
            </label>
            <Input
              id="draft-cover-title"
              value={draftState.coverTitle}
              onChange={(event) => {
                const nextValue = event.target.value;

                updateDraftState("coverTitle", (previous) => ({
                  ...previous,
                  coverTitle: nextValue,
                }));
              }}
            />
          </div>
          <div className="space-y-2">
            <label
              htmlFor="draft-date-range"
              className="text-sm font-semibold text-[color:var(--muted)]"
            >
              날짜 범위
            </label>
            <Textarea
              id="draft-date-range"
              value={draftState.dateRange}
              className="min-h-24"
              onChange={(event) => {
                const nextValue = event.target.value;

                updateDraftState("dateRange", (previous) => ({
                  ...previous,
                  dateRange: nextValue,
                }));
              }}
            />
          </div>
          <p className="text-sm leading-6 text-[color:var(--muted)]">
            cover 파라미터 키: {draft.cover.frontPhotoParameter},{" "}
            {draft.cover.backPhotoParameter}, dateRange, spineTitle
          </p>
        </DraftFieldSection>

        <DraftFieldSection
          id="draft-photo-section"
          eyebrow="Photos"
          title="대표 사진과 업로드 자산"
          badge={
            <DraftFieldStatusBadge edited={draftState.userEdited.heroPhoto} />
          }
          description="표지와 대표 장면 내지에 재사용할 핵심 사진을 확인하고, 업로드된 사진 역할을 점검합니다."
        >
          <div className="overflow-hidden rounded-[1.25rem] border border-[rgba(30,42,40,0.08)]">
            <img
              src={draft.photo.src}
              alt={draft.photo.alt}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div className="space-y-2">
            <label
              htmlFor="draft-photo-label"
              className="text-sm font-semibold text-[color:var(--muted)]"
            >
              대표 사진 라벨
            </label>
            <Input
              id="draft-photo-label"
              value={draftState.heroPhotoLabel}
              onChange={(event) => {
                const nextValue = event.target.value;

                updateDraftState("heroPhoto", (previous) => ({
                  ...previous,
                  heroPhotoLabel: nextValue,
                }));
              }}
            />
          </div>
          <ul className="space-y-2 rounded-[1rem] border border-[rgba(30,42,40,0.08)] bg-white/80 px-4 py-4 text-sm leading-6 text-[color:var(--foreground)]">
            {draft.sweetBook.uploadedPhotos.map((photo) => (
              <li key={photo.id}>
                {photo.label} · {photo.role} · {photo.orientation}
              </li>
            ))}
          </ul>
          <p className="text-sm leading-6 text-[color:var(--muted)]">
            {draft.photo.caption}
          </p>
        </DraftFieldSection>

        <DraftFieldSection
          id="draft-content-template-section"
          eyebrow="Contents"
          title="대표 내지 템플릿"
          badge={
            <DraftFieldStatusBadge
              edited={draftState.userEdited.contentTemplate}
            />
          }
          description="이번 책에서 기본 흐름으로 삼을 SweetBook content template을 고릅니다."
          className="lg:col-span-2"
        >
          {uploadContentPreview ? (
            <div className="rounded-[1rem] border border-[rgba(30,42,40,0.08)] bg-white/85 px-4 py-4 text-sm leading-6 text-[color:var(--foreground)]">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                upload preview
              </p>
              <p className="mt-2">
                {uploadContentPreview.date ?? "-"} ·{" "}
                {uploadContentPreview.title}
              </p>
              <p className="mt-1 text-[color:var(--muted)]">
                {uploadContentPreview.body}
              </p>
              {uploadContentPreview.episodes?.length ? (
                <p className="mt-2 text-xs text-[color:var(--muted)]">
                  장면 preview{" "}
                  {uploadContentPreview.episodes[0]?.episodeDate} /{" "}
                  메시지 {uploadContentPreview.episodes[0]?.messageCount}개
                </p>
              ) : null}
              {uploadContentPreview.contentPlan?.length ? (
                <p className="mt-2 text-xs text-[color:var(--muted)]">
                  내용 구성 {uploadContentPreview.contentPlan.length}개 준비
                </p>
              ) : null}
              {uploadContentPreview.pagePlan?.length ? (
                <p className="mt-1 text-xs text-[color:var(--muted)]">
                  페이지 구성 {uploadContentPreview.pagePlan.length}개 준비
                </p>
              ) : null}
            </div>
          ) : null}
          <fieldset className="grid gap-3">
            <legend className="sr-only">대표 내지 템플릿 선택</legend>
            {draft.contentTemplate.options.map((option) => {
              const checked = option.value === draftState.contentTemplate;

              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-[1.25rem] border px-4 py-4 transition-colors ${
                    checked
                      ? "border-[color:var(--accent)] bg-[rgba(187,90,60,0.08)]"
                      : "border-[rgba(30,42,40,0.08)] bg-white/70 hover:bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="draft-content-template"
                    value={option.value}
                    checked={checked}
                    onChange={() => {
                      updateDraftState("contentTemplate", (previous) => ({
                        ...previous,
                        contentTemplate: option.value,
                      }));
                    }}
                    className="mt-1 size-4 accent-[var(--accent)]"
                  />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[color:var(--foreground)]">
                      {option.label} · {option.templateUid}
                    </p>
                    <p className="text-sm leading-6 text-[color:var(--muted)]">
                      {option.description}
                    </p>
                    <p className="text-xs uppercase tracking-[0.16em] text-[color:var(--muted)]">
                      입력 항목: {option.parameterPreview}
                    </p>
                  </div>
                </label>
              );
            })}
          </fieldset>
        </DraftFieldSection>

        <DraftFieldSection
          id="draft-finalization-section"
          eyebrow="Finalization"
          title="최종화 준비"
          badge={
            <DraftFieldStatusBadge
              edited={draftState.userEdited.finalization}
            />
          }
          description="현재 페이지 수와 divider/publish 포함 여부를 확인하고 주문 전 확인 준비 상태를 점검합니다."
          className="lg:col-span-2"
        >
          <div className="flex items-start gap-4 rounded-[1.25rem] border border-[rgba(30,42,40,0.08)] bg-white/70 p-4">
            <Checkbox
              id="draft-finalization-ready"
              checked={draftState.finalizationReady}
              onChange={(event) => {
                const nextValue = event.target.checked;

                updateDraftState("finalization", (previous) => ({
                  ...previous,
                  finalizationReady: nextValue,
                }));
              }}
              className="mt-1"
            />
            <div className="space-y-1">
              <label
                htmlFor="draft-finalization-ready"
                className="text-sm font-semibold text-[color:var(--foreground)]"
              >
                최종화 준비 완료로 표시
              </label>
              <p className="text-sm leading-6 text-[color:var(--muted)]">
                {draft.finalization.description}
              </p>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-[1rem] border border-[rgba(30,42,40,0.08)] bg-white/80 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                현재 점검
              </p>
              <p className="mt-2 text-sm leading-6 text-[color:var(--foreground)]">
                {draft.finalization.nextCheck}
              </p>
            </div>
            <div className="rounded-[1rem] border border-[rgba(30,42,40,0.08)] bg-white/80 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                만들기 순서
              </p>
              <ul className="mt-2 space-y-1 text-sm leading-6 text-[color:var(--foreground)]">
                {draft.sweetBook.workflow.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="space-y-2">
            <label
              htmlFor="draft-finalization-note"
              className="text-sm font-semibold text-[color:var(--muted)]"
            >
              만들기 메모
            </label>
            <Textarea
              id="draft-finalization-note"
              value={draftState.finalizationNote}
              className="min-h-32"
              onChange={(event) => {
                const nextValue = event.target.value;
                setFinalizationNoteEdited(true);
                setDraftState((previous) => ({
                  ...previous,
                  finalizationNote: nextValue,
                }));
              }}
            />
          </div>
        </DraftFieldSection>

        <DraftFieldSection
          id="draft-action-connection-section"
          eyebrow="Connection"
          title="연결 확인"
          description="현재 책 정보 기준으로 backend order-actions endpoint를 호출해 실제 bookUid와 content pageCount를 확인합니다."
          className="lg:col-span-2"
        >
          <SweetBookAssemblyRunPanel
            draftId={draft.id}
            bookSpecUid={draft.sweetBook.bookSpecUid}
            theme={draft.sweetBook.theme}
            coverTemplateUid={draft.sweetBook.coverTemplateUid}
            dividerTemplateUid={draft.sweetBook.dividerTemplateUid}
            publishTemplateUid={draft.sweetBook.publishTemplateUid}
            pageMin={draft.sweetBook.pageMin}
            coverTitle={draftState.coverTitle}
            dateRange={draftState.dateRange}
            contentTemplate={{
              value: draftState.contentTemplate,
              templateUid: currentTemplate.templateUid,
              label: currentTemplate.label,
            }}
            contentTemplateOptions={draft.contentTemplate.options}
            pageRule={draft.sweetBook.pageRule}
          />
        </DraftFieldSection>
      </section>
    </>
  );
}
