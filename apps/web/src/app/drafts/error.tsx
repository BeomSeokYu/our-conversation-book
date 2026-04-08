"use client";

import { useEffect } from "react";
import { Button } from "@our-conversation-book/ui";
import Link from "next/link";
import {
  DraftRouteFrame,
  DraftStateCard,
} from "./_components/draft-review-shell";

export default function DraftListError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <DraftRouteFrame active="list">
      <DraftStateCard
        tone="error"
        title="책 만들기 상태를 불러오지 못했습니다"
        description="책 만들기 목록을 가져오는 중 문제가 발생했습니다. 잠시 후 다시 시도하거나 목록을 새로 열어 주세요."
        actions={
          <>
            <Button variant="secondary" onClick={() => reset()}>
              다시 시도
            </Button>
            <Button asChild>
              <Link href="/drafts">목록 새로 열기</Link>
            </Button>
          </>
        }
      >
        <p className="rounded-[1.25rem] bg-white/70 px-4 py-3 text-sm leading-6 text-[color:var(--muted)]">
          오류 내용: {error.message}
        </p>
      </DraftStateCard>
    </DraftRouteFrame>
  );
}
