"use client";

import {
  UploadDropzone,
} from "@our-conversation-book/ui";
import { useRouter } from "next/navigation";
import { type ChangeEvent, useMemo, useRef, useState } from "react";
import {
  defaultUploadSelection,
  storeLatestUploadSelection,
  type LatestUploadSelection,
} from "../../../../lib/assembly-upload-storage";
import { fetchKakaoUploadPreview } from "../../../../lib/kakao-upload-preview-api";
import { extractPhotoCapturedOn } from "../../../../lib/photo-date";

async function fileToText(file: File) {
  return file.text();
}

async function fileToBase64(file: File) {
  const buffer = await file.arrayBuffer();
  let binary = "";
  const bytes = new Uint8Array(buffer);

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return window.btoa(binary);
}

function clearTextSelection(selection: LatestUploadSelection): LatestUploadSelection {
  return {
    ...selection,
    plannerImplementation: null,
    product: null,
    txtFileName: null,
    txtContent: null,
    txtPreview: null,
    parsedFormat: null,
    participantNames: [],
    messageCount: 0,
    suggestedCoverTitle: null,
    suggestedDateRange: null,
    suggestedHeroPhotoLabel: null,
    suggestedContentTemplate: null,
    suggestedContentDate: null,
    suggestedContentTitle: null,
    suggestedContentBody: null,
    episodesPreview: [],
    contentPlan: [],
    pagePlan: [],
    validation: null,
    suggestedFinalizationNote: null,
    photoAssets: selection.photoAssets,
    selectedAt: new Date().toISOString(),
  };
}

function mergePreviewIntoSelection(
  selection: LatestUploadSelection,
  preview: Awaited<ReturnType<typeof fetchKakaoUploadPreview>>,
): LatestUploadSelection {
  return {
    ...selection,
    plannerImplementation: preview.implementation,
    product: preview.product,
    txtPreview:
      preview.assemblyDraft.txtPreview ??
      selection.txtPreview,
    parsedFormat: preview.parsed.format,
    participantNames: preview.parsed.participantNames,
    messageCount: preview.parsed.messageCount,
    suggestedCoverTitle: preview.assemblyDraft.suggestedCoverTitle,
    suggestedDateRange: preview.assemblyDraft.suggestedDateRange,
    suggestedHeroPhotoLabel: preview.assemblyDraft.suggestedHeroPhotoLabel,
    suggestedContentTemplate:
      preview.assemblyDraft.suggestedContentTemplate,
    suggestedContentDate: preview.assemblyDraft.suggestedContentDate,
    suggestedContentTitle: preview.assemblyDraft.suggestedContentTitle,
    suggestedContentBody: preview.assemblyDraft.suggestedContentBody,
    episodesPreview: preview.assemblyDraft.episodesPreview,
    contentPlan: preview.assemblyDraft.contentPlan,
    pagePlan: preview.assemblyDraft.pagePlan,
    validation: preview.validation,
    suggestedFinalizationNote:
      preview.assemblyDraft.suggestedFinalizationNote,
  };
}

export function UploadPageClient() {
  const router = useRouter();
  const [selection, setSelection] = useState<LatestUploadSelection>(
    defaultUploadSelection(),
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const previewRequestIdRef = useRef(0);

  const txtSelectionSummary = useMemo(() => {
    if (!selection.txtFileName) {
      return "아직 선택된 대화 파일이 없습니다.";
    }

    return `${selection.txtFileName}${selection.txtPreview ? ` · ${selection.txtPreview}` : ""
      }`;
  }, [selection.txtFileName, selection.txtPreview]);

  const photoSelectionSummary = useMemo(() => {
    if (selection.photoCount === 0) {
      return "아직 선택된 사진이 없습니다.";
    }

    return `${selection.photoCount}장 선택됨 · ${selection.photoNames
      .slice(0, 3)
      .join(", ")}${selection.photoNames.length > 3 ? " ..." : ""}`;
  }, [selection.photoCount, selection.photoNames]);

  const canMoveToPageReview = Boolean(
    selection.txtFileName &&
      selection.txtContent &&
      !isLoadingPreview &&
      selection.validation?.canStartBookCreation !== false,
  );
  const uploadStatusBanner = selection.txtFileName ? (
    <section
      className={`rounded-[1.5rem] border px-5 py-5 ${
        selection.validation?.canStartBookCreation === false
          ? "border-[rgba(192,57,43,0.18)] bg-[rgba(192,57,43,0.08)]"
          : "border-[rgba(0,88,188,0.16)] bg-[rgba(0,88,188,0.06)]"
      }`}
    >
      <div className="flex flex-col gap-2">
        <p
          className={`text-xs font-semibold uppercase tracking-[0.2em] ${
            selection.validation?.canStartBookCreation === false
              ? "text-[#9f2f21]"
              : "text-[color:var(--ui-color-primary)]"
          }`}
        >
          {isLoadingPreview ? "미리보기 계산 중" : "업로드 완료"}
        </p>
        <h2 className="text-xl font-bold text-[color:var(--ui-color-foreground)]">
          {isLoadingPreview
            ? "예상 페이지 수와 책 시작 가능 여부를 계산하고 있습니다."
            : selection.validation?.canStartBookCreation === false
              ? "업로드 단계에서 바로 페이지 부족 여부를 확인했습니다."
              : "파일을 선택했습니다. 다음 단계에서 페이지 구성을 정리합니다."}
        </h2>
        <p className="text-sm leading-6 text-[color:var(--ui-color-muted)]">
          {isLoadingPreview
            ? "대화 길이와 페이지 계획을 바탕으로 최소 페이지 충족 여부를 확인하고 있습니다."
            : selection.validation
              ? selection.validation.message
              : "페이지 확인 화면에서 요약과 페이지 계획을 만들고, 수정한 뒤 실제 대화책 생성을 시작합니다."}
        </p>
        {selection.validation ? (
          <div className="flex flex-wrap gap-2 pt-1 text-xs font-semibold text-[color:var(--ui-color-foreground)]">
            <span className="rounded-full bg-white/80 px-3 py-1">
              예상 {selection.validation.estimatedPageCount}페이지
            </span>
            <span className="rounded-full bg-white/80 px-3 py-1">
              최소 {selection.validation.minimumPageCount}페이지
            </span>
            {!selection.validation.canStartBookCreation ? (
              <span className="rounded-full bg-white/80 px-3 py-1 text-[#9f2f21]">
                {selection.validation.missingPageCount}페이지 부족
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  ) : null;

  const detectedPhotoDateCount = useMemo(
    () => selection.photoAssets.filter((photo) => photo.capturedOn).length,
    [selection.photoAssets],
  );

  async function handleTxtFile(file: File) {
    try {
      const content = await fileToText(file);
      setErrorMessage(null);
      const parsedFormat = file.name.toLowerCase().endsWith(".csv")
        ? "csv"
        : "txt";
      const nextSelection: LatestUploadSelection = {
        ...selection,
        plannerImplementation: null,
        product: null,
        txtFileName: file.name,
        txtContent: content,
        txtPreview:
          content.split(/\r?\n/).find(Boolean)?.slice(0, 80) ?? null,
        parsedFormat,
        participantNames: [],
        messageCount: 0,
        suggestedCoverTitle: null,
        suggestedDateRange: null,
        suggestedHeroPhotoLabel: null,
        suggestedContentTemplate: null,
        suggestedContentDate: null,
        suggestedContentTitle: null,
        suggestedContentBody: null,
        episodesPreview: [],
        contentPlan: [],
        pagePlan: [],
        validation: null,
        suggestedFinalizationNote: null,
        selectedAt: new Date().toISOString(),
      };
      const requestId = previewRequestIdRef.current + 1;

      previewRequestIdRef.current = requestId;

      setSelection(nextSelection);
      storeLatestUploadSelection(nextSelection);
      setIsLoadingPreview(true);

      const preview = await fetchKakaoUploadPreview({
        fileName: file.name,
        content,
      });

      if (previewRequestIdRef.current !== requestId) {
        return;
      }

      setSelection((current) => {
        if (
          current.txtFileName !== file.name ||
          current.txtContent !== content
        ) {
          return current;
        }

        const next = mergePreviewIntoSelection(current, preview);

        storeLatestUploadSelection(next);
        return next;
      });
    } catch (error) {
      const nextSelection = clearTextSelection(selection);
      setSelection(nextSelection);
      storeLatestUploadSelection(nextSelection);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "카카오 업로드 미리보기를 만들지 못했습니다.",
      );
    } finally {
      setIsLoadingPreview(false);
    }
  }

  async function handlePhotoFiles(files: File[]) {
    if (files.length === 0) {
      return;
    }

    setErrorMessage(null);
    const primaryPhoto = files[0];
    const photoAssets = await Promise.all(
      files.map(async (file) => ({
        name: file.name,
        mimeType: file.type || "image/png",
        bytesBase64: await fileToBase64(file),
        capturedOn: await extractPhotoCapturedOn(file),
      })),
    );
    const [primaryPhotoAsset] = photoAssets;
    const nextSelection: LatestUploadSelection = {
      ...selection,
      primaryPhotoName: primaryPhoto.name,
      primaryPhotoMimeType: primaryPhoto.type || "image/png",
      primaryPhotoBytesBase64: primaryPhotoAsset?.bytesBase64 ?? null,
      photoAssets,
      photoCount: files.length,
      photoNames: files.map((file) => file.name),
      selectedAt: new Date().toISOString(),
    };

    setSelection(nextSelection);
    storeLatestUploadSelection(nextSelection);
  }

  async function handleTxtFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    await handleTxtFile(file);
  }

  async function handlePhotoFilesChange(event: ChangeEvent<HTMLInputElement>) {
    await handlePhotoFiles(Array.from(event.target.files ?? []));
  }

  async function handleMoveToPageReview() {
    if (!selection.txtFileName || !selection.txtContent) {
      setErrorMessage("먼저 카카오톡 대화 txt 또는 csv 파일을 선택해 주세요.");
      return;
    }

    if (selection.validation?.canStartBookCreation === false) {
      setErrorMessage(
        selection.validation.message ??
          "현재 업로드한 대화로는 페이지 확인 단계로 넘어갈 수 없습니다.",
      );
      return;
    }

    router.push("/page-review");
  }

  return (
    <>
      <UploadDropzone
        className="max-w-[1440px]"
        workflowStep={1}
        eyebrow="Book creation"
        title="책 만들기를 시작합니다"
        description="카카오톡 내보내기 파일을 통한 책 만들기를 시작합니다. 카카오톡 대화는 필수입니다. 사진은 여러 장을 함께 올릴 수 있고, 대표 사진은 표지와 내지에 먼저 반영됩니다. 비회원은 업로드와 미리보기까지 진행할 수 있고, 주문 요청은 로그인 후 이어집니다."
        statusBanner={uploadStatusBanner}
        txtLabel="카카오톡 대화 업로드"
        photoLabel="책 만들기에 쓸 사진 업로드"
        txtHint="카카오톡 대화 내보내기 TXT 또는 CSV 파일"
        photoHint="표지와 안쪽 페이지에 반영할 사진을 함께 고릅니다."
        onTxtFileChange={handleTxtFileChange}
        onPhotoFilesChange={handlePhotoFilesChange}
        onTxtFileSelect={handleTxtFile}
        onPhotoFilesSelect={handlePhotoFiles}
        txtSelectionSummary={txtSelectionSummary}
        photoSelectionSummary={photoSelectionSummary}
        primaryAction={{
          label: isLoadingPreview ? "미리보기 계산 중..." : "페이지 확인",
          onClick: handleMoveToPageReview,
          disabled: !canMoveToPageReview,
        }}
      />
      {selection.photoAssets.length > 0 ? (
        <p className="text-center text-sm text-[color:var(--ui-color-muted)]">
          사진 {selection.photoAssets.length}장 중 {detectedPhotoDateCount}장은 촬영일을 읽었고, 나머지는 페이지 확인 단계에서 fallback 규칙으로 배치됩니다.
        </p>
      ) : null}
      {errorMessage ? (
        <p
          className="rounded-[1.25rem] border border-[rgba(192,57,43,0.2)] bg-[rgba(192,57,43,0.08)] px-4 py-3 text-sm text-[#9f2f21]"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}
    </>
  );
}
