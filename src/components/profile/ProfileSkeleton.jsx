import Skeleton from "../ui/Skeleton";
import ListingsSkeleton from "../listings/cards/ListingsSkeleton";

export default function ProfileSkeleton() {
    return (
        <div className="space-y-6">

            {/* Основна інформація */}
            <section
                role="status"
                className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-8"
            >
                <span className="sr-only">
                    Завантаження профілю...
                </span>

                <div className="flex flex-col gap-6 sm:flex-row sm:items-start">

                    {/* Аватар */}
                    <Skeleton className="mx-auto h-28 w-28 shrink-0 rounded-full sm:mx-0 sm:h-32 sm:w-32" />

                    {/* Інформація користувача */}
                    <div className="flex min-w-0 flex-1 flex-col items-center sm:items-start">

                        {/* Ім'я */}
                        <Skeleton className="h-8 w-48 max-w-full rounded-lg sm:h-9 sm:w-64" />

                        {/* Онлайн-статус */}
                        <Skeleton className="mt-3 h-3 w-24 rounded-lg" />

                        {/* Місто */}
                        <Skeleton className="mt-4 h-4 w-32 rounded-lg" />

                        {/* Дата реєстрації */}
                        <Skeleton className="mt-3 h-4 w-56 max-w-full rounded-lg" />

                        {/* Рейтинг */}
                        <Skeleton className="mt-3 h-4 w-40 rounded-lg" />

                        {/* Кількість відгуків */}
                        <Skeleton className="mt-3 h-4 w-44 rounded-lg" />

                        {/* Статистика */}
                        <div className="mt-4 w-full border-t border-border pt-4">
                            <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                                <Skeleton className="h-6 w-24 rounded-full" />
                                <Skeleton className="h-6 w-24 rounded-full" />
                                <Skeleton className="h-6 w-32 rounded-full" />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Секція оголошень */}
            <section className="rounded-3xl border border-border bg-surface p-4 shadow-card sm:p-7">

                <div className="mb-5 flex items-center justify-between gap-3">
                    <Skeleton className="h-6 w-40 rounded-lg" />
                    <Skeleton className="h-8 w-24 rounded-xl" />
                </div>

                <ListingsSkeleton
                    viewMode="grid"
                    compact
                    count={4}
                />

            </section>
        </div>
    );
}