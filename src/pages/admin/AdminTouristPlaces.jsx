import { useRef, useState } from "react";
import Swal from "sweetalert2";

import {
    collection,
    doc,
    documentId,
    getDocFromServer,
    getDocsFromServer,
    limit,
    orderBy,
    query,
    startAfter,
    runTransaction,
} from "firebase/firestore";

import {
    Database,
    Search,
    Play,
    ShieldCheck,
    LoaderCircle,
    AlertTriangle,
    CheckCircle2,
} from "lucide-react";

import { auth, db } from "../../firebase";

import {
    buildListingSearchTokens,
} from "../../utils/listingSearch";

import {
    invalidateHomeListingsCache,
} from "../../utils/homeListingsCache";

const BATCH_SIZE = 200;
const UPDATE_BATCH_SIZE = 25;

const createEmptyStats = () => ({
    total: 0,
    missing: 0,
    ready: 0,
    invalid: 0,
    missingListings: [],
});

// Перевірка наявності пошукових токенів
const getSearchTokensStatus = (data) => {
    if (
        data.searchTokens === undefined ||
        data.searchTokens === null
    ) {
        return "missing";
    }

    if (!Array.isArray(data.searchTokens)) {
        return "invalid";
    }

    if (data.searchTokens.length === 0) {
        return "missing";
    }

    return "ready";
};

// Перевірка прав адміністратора
const checkAdminAccess = async () => {
    const user = auth.currentUser;

    if (!user) {
        throw new Error(
            "Потрібно увійти в обліковий запис адміністратора."
        );
    }

    const snapshot = await getDocFromServer(
        doc(db, "users", user.uid)
    );

    if (
        !snapshot.exists() ||
        snapshot.data()?.role !== "admin" ||
        snapshot.data()?.blocked === true
    ) {
        throw new Error(
            "Ця операція доступна лише адміністратору."
        );
    }
};

// Послідовне читання всіх оголошень
const processAllListings = async (onPage) => {
    let cursor = null;

    while (true) {
        const constraints = [
            orderBy(documentId()),
            limit(BATCH_SIZE),
        ];

        if (cursor) {
            constraints.push(startAfter(cursor));
        }

        const snapshot = await getDocsFromServer(
            query(
                collection(db, "listings"),
                ...constraints
            )
        );

        if (snapshot.empty) {
            break;
        }

        await onPage(snapshot.docs);

        cursor =
            snapshot.docs[snapshot.docs.length - 1];

        if (snapshot.docs.length < BATCH_SIZE) {
            break;
        }
    }
};

export default function AdminTouristPlaces() {
    const [busy, setBusy] = useState("");

    const [stats, setStats] = useState(null);

    const [progress, setProgress] = useState({
        scanned: 0,
        updated: 0,
        skipped: 0,
    });

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const busyRef = useRef(false);

    // =====================================
    // ПЕРЕВІРКА БАЗИ ДАНИХ
    // =====================================

    const handleScan = async () => {
        if (busyRef.current) return;

        busyRef.current = true;

        setBusy("scan");
        setStats(null);
        setError("");
        setMessage("");

        setProgress({
            scanned: 0,
            updated: 0,
            skipped: 0,
        });

        try {
            await checkAdminAccess();

            const result = createEmptyStats();

            await processAllListings(async (documents) => {
                documents.forEach((document) => {
                    const data = document.data();

                    const status =
                        getSearchTokensStatus(data);

                    result.total += 1;
                    result[status] += 1;

                    if (status === "missing") {
                        result.missingListings.push({
                            id: document.id,
                            title:
                                data.title || "Без назви",
                            status:
                                data.status || "Невідомий",
                            listingKind:
                                data.listingKind || "Невідомий",
                        });
                    }
                });

                setProgress({
                    scanned: result.total,
                    updated: 0,
                    skipped: 0,
                });
            });

            setStats({ ...result });

            setMessage(
                result.missing > 0
                    ? `Перевірку завершено. Знайдено ${result.missing} оголошень без пошукових токенів.`
                    : "Перевірку завершено. Відсутніх або порожніх searchTokens не знайдено."
            );

        } catch (error) {
            console.error(
                "Помилка перевірки searchTokens:",
                error
            );

            setStats(null);

            setError(
                error.message ||
                "Не вдалося перевірити базу даних."
            );

        } finally {
            busyRef.current = false;
            setBusy("");
        }
    };

    // =====================================
    // ВІДНОВЛЕННЯ ПОШУКОВИХ ТОКЕНІВ
    // =====================================

    const handleMigration = async () => {
        if (
            busyRef.current ||
            !stats ||
            stats.missing === 0
        ) {
            return;
        }

        busyRef.current = true;

        setBusy("confirm");

        let updated = 0;
        let skipped = 0;
        let scanned = 0;

        try {
            const confirmation = await Swal.fire({
                icon: "warning",

                title: "Відновити пошукові токени?",

                html: `
                    <div style="text-align:left;line-height:1.7;font-size:14px;">
                        <p>
                            Буде згенеровано поле
                            <strong>searchTokens</strong>
                            для оголошень, у яких воно
                            відсутнє або порожнє.
                        </p>

                        <p style="margin-top:10px;">
                            Знайдено оголошень:
                            <strong>${stats.missing}</strong>
                        </p>

                        <p style="margin-top:10px;">
                            Наявні токени та всі інші поля
                            документів залишаться без змін.
                        </p>
                    </div>
                `,

                input: "text",
                inputPlaceholder: "Введіть TOKENS",

                showCancelButton: true,

                confirmButtonText: "Запустити відновлення",
                cancelButtonText: "Скасувати",

                confirmButtonColor: "#2563eb",
                cancelButtonColor: "#64748b",

                reverseButtons: true,

                preConfirm: (value) => {
                    if (
                        String(value)
                            .trim()
                            .toUpperCase() !== "TOKENS"
                    ) {
                        Swal.showValidationMessage(
                            "Введіть TOKENS для підтвердження."
                        );

                        return false;
                    }

                    return true;
                },
            });

            if (!confirmation.isConfirmed) {
                return;
            }

            setBusy("migration");
            setError("");
            setMessage("");

            setProgress({
                scanned: 0,
                updated: 0,
                skipped: 0,
            });

            await checkAdminAccess();

            const missingListings =
                stats.missingListings;

            // Оновлюємо лише знайдені документи
            // невеликими пакетами
            for (
                let index = 0;
                index < missingListings.length;
                index += UPDATE_BATCH_SIZE
            ) {
                const currentBatch =
                    missingListings.slice(
                        index,
                        index + UPDATE_BATCH_SIZE
                    );

                const result = await runTransaction(
                    db,
                    async (transaction) => {
                        let batchUpdated = 0;
                        let batchSkipped = 0;

                        // Повторно читаємо лише документи,
                        // які потребують оновлення
                        const snapshots = await Promise.all(
                            currentBatch.map((listing) =>
                                transaction.get(
                                    doc(
                                        db,
                                        "listings",
                                        listing.id
                                    )
                                )
                            )
                        );

                        snapshots.forEach((snapshot) => {
                            // Оголошення могло бути видалено
                            if (!snapshot.exists()) {
                                batchSkipped += 1;
                                return;
                            }

                            const data = snapshot.data();

                            // Токени могли бути додані
                            // після попередньої перевірки
                            if (
                                getSearchTokensStatus(data) !==
                                "missing"
                            ) {
                                batchSkipped += 1;
                                return;
                            }

                            const searchTokens =
                                buildListingSearchTokens(data);

                            // Не записуємо порожній масив
                            if (searchTokens.length === 0) {
                                batchSkipped += 1;
                                return;
                            }

                            // Змінюємо виключно searchTokens
                            transaction.update(snapshot.ref, {
                                searchTokens,
                            });

                            batchUpdated += 1;
                        });

                        return {
                            updated: batchUpdated,
                            skipped: batchSkipped,
                        };
                    }
                );

                updated += result.updated;
                skipped += result.skipped;
                scanned += currentBatch.length;

                setProgress({
                    scanned,
                    updated,
                    skipped,
                });
            }

            setStats(null);

            setMessage(
                `Відновлення завершено! Оновлено: ${updated}. Пропущено: ${skipped}.`
            );

            await Swal.fire({
                icon: "success",

                title: "Готово!",

                html: `
                    <p>Відновлення пошукових токенів завершено.</p>

                    <p style="margin-top:10px;">
                        Оновлено оголошень:
                        <strong>${updated}</strong>
                    </p>

                    <p style="margin-top:5px;">
                        Пропущено:
                        <strong>${skipped}</strong>
                    </p>
                `,

                confirmButtonText: "Зрозуміло",
                confirmButtonColor: "#2563eb",
            });

        } catch (error) {
            console.error(
                "Помилка відновлення searchTokens:",
                error
            );

            setStats(null);

            setError(
                `Не вдалося завершити відновлення. ` +
                `Успішно оновлено: ${updated}. ` +
                `Виконайте повторну перевірку. ` +
                (error.message || "")
            );

        } finally {
            // Очищення локального кешу оголошень
            // навіть при частково успішній міграції
            if (updated > 0) {
                invalidateHomeListingsCache();
            }

            busyRef.current = false;
            setBusy("");
        }
    };

    return (
        <section className="space-y-6">

            {/* Заголовок сторінки */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">

                <div className="flex items-start gap-4">

                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                        <Database size={24} />
                    </div>

                    <div>

                        <h1 className="text-xl font-black text-slate-950 sm:text-2xl">
                            Обслуговування бази RBoard
                        </h1>

                        <p className="mt-2 text-sm leading-6 text-slate-500">
                            Перевірка та відновлення пошукових
                            токенів оголошень у Firestore.
                        </p>

                    </div>

                </div>

            </div>

            {/* Основний інструмент */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

                <div className="flex items-center gap-2">

                    <ShieldCheck
                        size={20}
                        className="text-blue-600"
                    />

                    <h2 className="text-base font-bold text-slate-900">
                        Відновлення searchTokens
                    </h2>

                </div>

                <p className="mt-3 text-sm leading-6 text-slate-600">
                    Інструмент перевіряє всі оголошення
                    та генерує пошукові токени для документів,
                    у яких поле <strong>searchTokens</strong>
                    {" "}відсутнє або містить порожній масив.
                    Наявні непорожні масиви не змінюються.
                </p>

                {/* Кнопки керування */}
                <div className="mt-5 grid gap-3 sm:grid-cols-2">

                    <button
                        type="button"
                        onClick={handleScan}
                        disabled={Boolean(busy)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {busy === "scan" ? (
                            <LoaderCircle
                                size={18}
                                className="animate-spin"
                            />
                        ) : (
                            <Search size={18} />
                        )}

                        {busy === "scan"
                            ? "Перевіряємо..."
                            : "Перевірити базу"}
                    </button>

                    <button
                        type="button"
                        onClick={handleMigration}
                        disabled={
                            Boolean(busy) ||
                            !stats ||
                            stats.missing === 0
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {busy === "migration" ? (
                            <LoaderCircle
                                size={18}
                                className="animate-spin"
                            />
                        ) : (
                            <Play size={18} />
                        )}

                        {busy === "migration"
                            ? "Відновлюємо..."
                            : "Відновити searchTokens"}
                    </button>

                </div>

                {/* Прогрес операції */}
                {(busy === "scan" || busy === "migration") && (
                    <div className="mt-5 rounded-xl bg-slate-50 p-4">

                        <div className="flex items-center gap-2">

                            <LoaderCircle
                                size={17}
                                className="animate-spin text-blue-600"
                            />

                            <span className="text-sm font-semibold text-slate-700">
                                {busy === "scan"
                                    ? "Перевірка оголошень..."
                                    : "Генерація пошукових токенів..."}
                            </span>

                        </div>

                        <p className="mt-2 text-xs text-slate-500">
                            Перевірено: {progress.scanned}
                            {" · "}
                            Оновлено: {progress.updated}
                            {" · "}
                            Пропущено: {progress.skipped}
                        </p>

                        {busy === "migration" &&
                            stats?.missing > 0 && (
                                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">

                                    <div
                                        className="h-full rounded-full bg-blue-600 transition-all"
                                        style={{
                                            width: `${Math.min(
                                                100,
                                                Math.round(
                                                    progress.scanned /
                                                    stats.missing *
                                                    100
                                                )
                                            )}%`,
                                        }}
                                    />

                                </div>
                            )}

                    </div>
                )}

                {/* Помилки */}
                {error && (
                    <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4">

                        <AlertTriangle
                            size={18}
                            className="shrink-0 text-red-600"
                        />

                        <p className="text-sm text-red-700">
                            {error}
                        </p>

                    </div>
                )}

                {/* Успішне виконання */}
                {message && (
                    <div className="mt-5 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4">

                        <CheckCircle2
                            size={18}
                            className="shrink-0 text-emerald-600"
                        />

                        <p className="text-sm text-emerald-700">
                            {message}
                        </p>

                    </div>
                )}

            </div>

            {/* Статистика перевірки */}
            {stats && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

                    {[
                        {
                            label: "Усього оголошень",
                            value: stats.total,
                            color: "text-slate-900",
                        },
                        {
                            label: "Без пошукових токенів",
                            value: stats.missing,
                            color: "text-amber-600",
                        },
                        {
                            label: "Мають пошукові токени",
                            value: stats.ready,
                            color: "text-emerald-600",
                        },
                        {
                            label: "Некоректний тип поля",
                            value: stats.invalid,
                            color: "text-red-600",
                        },
                    ].map((item) => (
                        <div
                            key={item.label}
                            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                        >

                            <p className="text-xs font-semibold text-slate-500">
                                {item.label}
                            </p>

                            <p className={`mt-2 text-3xl font-black ${item.color}`}>
                                {item.value}
                            </p>

                        </div>
                    ))}

                </div>
            )}

            {/* Список оголошень без токенів */}
            {stats?.missing > 0 && (
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

                    <h2 className="text-base font-bold text-slate-900">
                        Оголошення без searchTokens
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Знайдено: {stats.missing}
                    </p>

                    <div className="mt-4 max-h-96 space-y-2 overflow-y-auto pr-1">

                        {stats.missingListings
                            .slice(0, 50)
                            .map((listing, index) => (
                                <div
                                    key={listing.id}
                                    className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
                                >

                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-xs font-bold text-blue-700">
                                        {index + 1}
                                    </span>

                                    <div className="min-w-0 flex-1">

                                        <p className="break-words text-sm font-bold text-slate-900">
                                            {listing.title}
                                        </p>

                                        <p className="mt-1 break-all text-xs text-slate-500">
                                            ID: {listing.id}
                                        </p>

                                        <div className="mt-2 flex flex-wrap gap-2">

                                            <span className="rounded-full bg-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600">
                                                {listing.status}
                                            </span>

                                            <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-600">
                                                {listing.listingKind}
                                            </span>

                                        </div>

                                    </div>

                                </div>
                            ))}

                    </div>

                    {stats.missing > 50 && (
                        <p className="mt-3 text-xs text-slate-500">
                            Показано перші 50 оголошень.
                            Оновлення виконається для всіх
                            {` ${stats.missing} `}знайдених документів.
                        </p>
                    )}

                </div>
            )}

            {/* Некоректні поля */}
            {stats?.invalid > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    Знайдено {stats.invalid} оголошень,
                    у яких searchTokens не є масивом.
                    Ці документи пропускаються та потребують
                    окремої перевірки.
                </div>
            )}

            {/* Інформація про роботу інструмента */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">

                <h3 className="text-sm font-bold text-slate-900">
                    Як працює відновлення
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                    База перевіряється пакетами по {BATCH_SIZE}
                    {" "}документів. Оновлення здійснюється лише
                    для знайдених оголошень пакетами
                    по {UPDATE_BATCH_SIZE} документів.
                    Токени генеруються за допомогою
                    наявної функції buildListingSearchTokens.
                </p>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                    Статуси, дати, фотографії, контакти,
                    перегляди та інші поля залишаються
                    незмінними.
                </p>

                <p className="mt-3 text-xs leading-5 text-slate-500">
                    Під час оновлення не закривайте сторінку.
                    Повторний запуск не перезаписує
                    вже наявні непорожні масиви токенів.
                </p>

            </div>

        </section>
    );
}