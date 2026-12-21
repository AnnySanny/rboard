import { MessageSquareQuote } from "lucide-react";

export default function PortfolioTestimonials() {
    return (
        <section className="rounded-3xl border border-border bg-surface p-4 shadow-card sm:p-8">

            <div className="flex flex-wrap items-center justify-between gap-2">

                <h2 className="flex items-center gap-2 text-base font-medium text-primary sm:text-lg">

                    <MessageSquareQuote
                        size={20}
                        strokeWidth={1.8}
                        className="shrink-0 text-accent"
                    />

                    Відгуки клієнтів

                </h2>

                <span className="rounded-full border border-accent-border bg-accent-soft px-2.5 py-1 text-[10px] font-semibold text-accent sm:text-xs">
                    Партнерський блок
                </span>

            </div>

            <div className="mt-5 rounded-2xl border border-dashed border-border-strong bg-muted p-6 text-center">

                <p className="text-sm text-tertiary">
                    Відгуки клієнтів поки не додані.
                </p>

            </div>

        </section>
    );
}