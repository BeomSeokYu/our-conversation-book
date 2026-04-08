"use client";

import { useEffect } from "react";
import { Button } from "@our-conversation-book/ui";
import Link from "next/link";
import {
  DraftRouteFrame,
  DraftStateCard,
} from "../_components/draft-review-shell";

export default function DraftDetailError({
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
    <DraftRouteFrame active="detail">
      <DraftStateCard
        tone="error"
        title="책 만들기 상세를 불러오지 못했습니다"
        description="책 만들기 내용을 가져오는 중 문제가 발생했습니다. 잠시 후 다시 시도하거나 목록으로 돌아가 주세요."
        actions={
          <>
            <Button variant="secondary" onClick={() => reset()}>
              다시 시도
            </Button>
            <Button asChild>
              <Link href="/drafts">책 상태 목록으로 이동</Link>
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
