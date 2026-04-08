import { DraftRouteFrame } from "./_components/draft-review-shell";

export default function DraftListLoading() {
  return (
    <DraftRouteFrame active="list">
      <div aria-live="polite" aria-busy="true" className="sr-only">
        책 만들기 상태를 불러오는 중입니다.
      </div>
    </DraftRouteFrame>
  );
}
