export function Spinner({ size = "md" }: { size?: "sm" | "md" }) {
  const dims = size === "sm" ? "h-4 w-4 border-2" : "h-8 w-8 border-[3px]";
  return <span className={`inline-block animate-spin rounded-full border-current border-t-transparent ${dims}`} aria-hidden="true" />;
}

export function LoadingState({ text = "Загрузка..." }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-brand-600" role="status" aria-live="polite">
      <Spinner />
      <span className="text-sm text-slate-600">{text}</span>
    </div>
  );
}
