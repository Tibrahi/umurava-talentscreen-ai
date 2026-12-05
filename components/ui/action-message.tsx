import { cn } from "@/components/ui/cn";

interface ActionMessageProps {
  type: "success" | "error" | "info";
  message: string;
}

// Reusable inline status banner used after user actions (save, upload, run screening).
// This keeps feedback consistent and clear across all pages.
export function ActionMessage({ type, message }: ActionMessageProps) {
  return (
    <div
      className={cn(
        "rounded-lg border px-3 py-2 text-sm",
        type === "success" && "border-gray-200 bg-white text-gray-900",
        type === "error" && "border-gray-200 bg-white text-gray-900",
        type === "info" && "border-gray-200 bg-white text-gray-900"
      )}
      role="status"
      aria-live="polite"
    >
      {message}
    </div>
  );
}
