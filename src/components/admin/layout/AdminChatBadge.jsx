export default function AdminChatBadge({
    count = 0,
    compact = false,
    onBrand = false,
    className = "",
}) {
    if (count <= 0) return null;

    const title = `Непрочитаних чатів: ${count}`;

    if (compact) {
        return (
            <span
                title={title}
                aria-hidden="true"
                className={`h-2.5 w-2.5 shrink-0 rounded-full ring-2 ${
                    onBrand
                        ? "bg-on-brand ring-brand"
                        : "bg-accent ring-surface"
                } ${className}`}
            />
        );
    }

    return (
        <span
            title={title}
            className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full border px-1.5 text-[10px] font-bold tabular-nums ${
                onBrand
                    ? "border-on-brand/20 bg-on-brand/15 text-on-brand"
                    : "border-accent-border bg-accent-soft text-accent"
            } ${className}`}
        >
            {count > 99 ? "99+" : count}
        </span>
    );
}