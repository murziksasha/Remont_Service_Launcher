import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Props = {
  id: string;
  focus: string;
  className?: string;
  children: ReactNode;
  onPress: (id: string) => void;
  onHold?: (id: string) => void;
};

export function FButton({ id, focus, className, children, onPress, onHold }: Props) {
  const timer = useRef<number | null>(null);
  const held = useRef(false);
  const cancelled = useRef(false);

  function clear() {
    if (timer.current != null) window.clearTimeout(timer.current);
    timer.current = null;
  }

  return (
    <button
      id={id}
      type="button"
      tabIndex={-1}
      data-focused={focus === id ? "true" : "false"}
      className={cn(className, focus === id && "tv-focus")}
      onContextMenu={(event) => {
        if (!onHold) return;
        event.preventDefault();
        onHold(id);
      }}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        held.current = false;
        cancelled.current = false;
        if (!onHold) return;
        clear();
        timer.current = window.setTimeout(() => {
          held.current = true;
          onHold(id);
        }, 520);
      }}
      onPointerLeave={() => {
        clear();
        cancelled.current = true;
      }}
      onPointerUp={() => {
        clear();
        if (cancelled.current) {
          cancelled.current = false;
          return;
        }
        if (!held.current) onPress(id);
        held.current = false;
      }}
      onPointerCancel={() => {
        clear();
        cancelled.current = true;
      }}
    >
      {children}
    </button>
  );
}
