import { useEffect, useRef, useState } from "react";

export function GenericMiddleEllipsis({ value, className = "text-left" }: { value: string; className?: string }) {
  const labelRef = useRef<HTMLSpanElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  useEffect(() => {
    const label = labelRef.current;
    const measure = measureRef.current;
    if (!label || !measure) return;
    const updateOverflow = () =>
      setIsOverflowing(measure.getBoundingClientRect().width > label.clientWidth);
    updateOverflow();
    const observer = new ResizeObserver(updateOverflow);
    observer.observe(label);
    return () => observer.disconnect();
  }, [value]);

  const splitAt = Math.ceil(value.length / 2);
  return (
    <span ref={labelRef} className={`relative min-w-0 flex-1 overflow-hidden ${className}`}>
      <span ref={measureRef} className="pointer-events-none absolute invisible whitespace-nowrap">
        {value}
      </span>
      {isOverflowing ? (
        <span className={`grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] ${className}`}>
          <span className={`overflow-hidden whitespace-nowrap ${className}`}>{value.slice(0, splitAt)}</span>
          <span aria-hidden="true">…</span>
          <span className="overflow-hidden whitespace-nowrap text-right">{value.slice(splitAt)}</span>
        </span>
      ) : (
        <span className={`block truncate ${className}`}>{value}</span>
      )}
    </span>
  );
}
