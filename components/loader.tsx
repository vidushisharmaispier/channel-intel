/** Centered "typing" loader: a chat bubble with three bouncing dots. */
export function BubbleLoader({ label = "Loading…" }: { label?: string }) {
  
  return (
    <div role="status" aria-live="polite" className="flex min-h-[calc(100vh-7rem)] w-full flex-col items-center justify-center gap-5">
     <div className="loader"></div>
      {/* <div className="loader-wrap" aria-hidden>
        <span className="loader-float loader-float-1" />
        <span className="loader-float loader-float-2" />
        <span className="loader-float loader-float-3" />
        <div className="loader-bubble">
          <span className="loader-dot" />
          <span className="loader-dot" />
          <span className="loader-dot" />
        </div>
        <span className="loader-tail loader-tail-1" />
        <span className="loader-tail loader-tail-2" />
      </div> */}
      <p className="text-[14px] text-muted">{label}</p>
    </div>
  );
}
