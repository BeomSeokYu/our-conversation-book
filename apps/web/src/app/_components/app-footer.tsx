export function AppFooter() {
  return (
    <footer className="mt-auto border-t border-[rgba(193,198,215,0.18)] bg-white/72">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-8 text-center md:px-8 md:py-10">
        <div className="flex flex-col gap-2">
          <p className="text-lg font-bold tracking-tight text-[color:var(--ui-color-foreground)]">
            우리의 대화책
          </p>
        </div>
        <p className="text-xs text-[color:var(--ui-color-muted)]">
          © 2026 우리의 대화책. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
