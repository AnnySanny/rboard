import Skeleton from "../../ui/Skeleton";

export default function ListingDetailsSkeleton() {
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-overlay/60 p-2 backdrop-blur-sm sm:p-4">

            <div
                role="status"
                className="listing-modal-scroll relative max-h-[94vh] w-full max-w-4xl overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface text-left shadow-elevated sm:max-h-[90vh] sm:rounded-3xl"
            >
                <span className="sr-only">
                    Завантаження оголошення...
                </span>

                {/* Заглушка кнопки закриття */}
                <Skeleton className="absolute right-4 top-4 z-20 h-10 w-10 rounded-full" />

                {/* Верхня частина */}
                <div className="border-b border-border bg-muted p-5 pr-16 sm:p-8 sm:pr-20">

                    <div className="flex items-center gap-3">
                        <Skeleton className="h-7 w-24 rounded-full" />
                        <Skeleton className="h-4 w-28 rounded-lg" />
                    </div>

                    {/* Назва */}
                    <Skeleton className="mt-5 h-8 w-4/5 rounded-lg sm:h-10" />

                    {/* Інформація про оголошення */}
                    <div className="mt-5 flex flex-wrap gap-4">
                        <Skeleton className="h-4 w-28 rounded-lg" />
                        <Skeleton className="h-4 w-24 rounded-lg" />
                        <Skeleton className="h-4 w-36 rounded-lg" />
                    </div>
                </div>

                {/* Основна частина */}
                <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_280px]">

                    {/* Опис */}
                    <section>
                        <Skeleton className="h-6 w-40 rounded-lg" />

                        <div className="mt-5 space-y-3">
                            <Skeleton className="h-4 w-full rounded-lg" />
                            <Skeleton className="h-4 w-full rounded-lg" />
                            <Skeleton className="h-4 w-5/6 rounded-lg" />
                            <Skeleton className="h-4 w-3/4 rounded-lg" />
                            <Skeleton className="h-4 w-2/5 rounded-lg" />
                        </div>
                    </section>

                    {/* Контактна інформація */}
                    <aside className="rounded-2xl border border-border bg-muted p-5">
                        <Skeleton className="h-5 w-40 rounded-lg" />

                        <div className="mt-5 flex items-center gap-3">
                            <Skeleton className="h-12 w-12 shrink-0 rounded-full" />

                            <div className="flex-1 space-y-2">
                                <Skeleton className="h-4 w-3/4 rounded-lg" />
                                <Skeleton className="h-3 w-1/2 rounded-lg" />
                            </div>
                        </div>

                        <div className="mt-6 space-y-3">
                            <Skeleton className="h-10 w-full rounded-xl" />
                            <Skeleton className="h-10 w-full rounded-xl" />
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
}