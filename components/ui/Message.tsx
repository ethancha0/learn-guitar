import Link from "next/link";
import { buttonVariants } from "./Button";

/** Centred message for a surface with nothing to show yet: loading or failed. */
export function Message({
  title,
  detail,
  backToLibrary,
}: {
  title: string;
  detail?: string;
  backToLibrary?: boolean;
}) {
  return (
    <div
      role={backToLibrary ? "alert" : "status"}
      className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-16 text-center"
    >
      <p className="text-xl font-bold tracking-[-0.02em]">{title}</p>
      {detail && (
        <p className="max-w-sm text-[15px] leading-[22px] text-ink-muted">
          {detail}
        </p>
      )}
      {backToLibrary && (
        <Link
          href="/library"
          className={buttonVariants({
            variant: "secondary",
            className: "mt-4",
          })}
        >
          Back to library
        </Link>
      )}
    </div>
  );
}
