import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Database,
    Play,
    Square,
    RefreshCw,
    CheckCircle2,
    AlertCircle,
    Clock3,
    ExternalLink,
    Download,
} from "lucide-react";

import { auth } from "../../../firebase";

import {
    generateFilterCombinations,
} from "../../../utils/testing/generateFilterCombinations";
import {
    generateHomeFilterCombinations,
} from "../../../utils/testing/generateHomeFilterCombinations";
import {
    runIndexTests,
} from "../../../utils/testing/firestoreIndexTester";


const FirestoreIndexTester = ({

    disabled = false,

    onRunningChange,

}) => {

    const [mode, setMode] = useState("all");

    const [ownerUid, setOwnerUid] = useState("");

    const [categoryId, setCategoryId] = useState("");

    const [combinations, setCombinations] = useState([]);

    const [results, setResults] = useState({});

    const [running, setRunning] = useState(false);

    const [onlyErrors, setOnlyErrors] = useState(false);

    const [error, setError] = useState("");


    const runRef = useRef(null);

    const mountedRef = useRef(true);


    useEffect(() => {

        mountedRef.current = true;

        return () => {

            mountedRef.current = false;

            if (runRef.current) {

                runRef.current.stopped = true;
            }
        };

    }, []);


    // ЗАПУСК ПЕРЕВІРКИ

    const executeTests = async (tests, fresh = false) => {

        if (
            runRef.current ||
            disabled ||
            tests.length === 0
        ) {
            return;
        }


        const currentRun = {
            stopped: false,
        };

        runRef.current = currentRun;


        setRunning(true);

        setError("");

        onRunningChange?.(true);


        if (fresh) {

            setCombinations(tests);

            setResults({});

            setOnlyErrors(false);
        }


        try {

            await runIndexTests({

                combinations: tests,

                shouldStop: () =>
                    currentRun.stopped ||
                    !mountedRef.current,

                onResult: (result) => {

                    if (!mountedRef.current) {
                        return;
                    }

                    setResults((previous) => ({

                        ...previous,

                        [result.id]: result,

                    }));
                },

            });

        } catch (error) {

            if (mountedRef.current) {

                setError(
                    error.message ||
                    "Не вдалося виконати перевірку."
                );
            }

        } finally {

            runRef.current = null;

            if (mountedRef.current) {

                setRunning(false);

                onRunningChange?.(false);
            }
        }
    };


    // НОВА ПЕРЕВІРКА

    const handleStart = () => {

        const uid =
            ownerUid.trim() ||
            auth.currentUser?.uid;

        if (!uid) {

            setError(
                "Не вдалося визначити UID."
            );

            return;
        }


        const tests =
            mode === "home"
                ? generateHomeFilterCombinations({
                    uid,
                    search: "тест",
                    category: "Продаж",
                })
                : generateFilterCombinations({
                    uid,
                    mode,
                    search: "тест",
                    categoryId:
                        categoryId.trim() ||
                        "__index_test__",
                });


        executeTests(tests, true);
    };


    // ЗУПИНКА ПЕРЕВІРКИ

    const handleStop = () => {

        if (runRef.current) {

            runRef.current.stopped = true;
        }
    };


    // ПОВТОРЕННЯ НЕВДАЛИХ ЗАПИТІВ

    const handleRetry = () => {

        const failed = combinations.filter(
            (item) =>
                results[item.id]?.status === "error"
        );

        executeTests(failed);
    };


    // ПРОДОВЖЕННЯ НЕЗАВЕРШЕНИХ ТЕСТІВ

    const handleContinue = () => {

        const pending = combinations.filter(
            (item) => !results[item.id]
        );

        executeTests(pending);
    };


    // ЕКСПОРТ РЕЗУЛЬТАТІВ

    const handleExport = () => {

        const data = combinations.map(
            (item) => ({

                ...item,

                result:
                    results[item.id] || null,

            })
        );


        const blob = new Blob(

            [JSON.stringify(data, null, 2)],

            {
                type: "application/json",
            }
        );


        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download =
            "rboard-index-test-results.json";

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(
            () => URL.revokeObjectURL(url),
            1000
        );
    };


    // СТАТИСТИКА

    const total = combinations.length;

    const completed =
        Object.keys(results).length;

    const successCount =
        Object.values(results).filter(
            (item) => item.status === "success"
        ).length;

    const errorCount =
        Object.values(results).filter(
            (item) => item.status === "error"
        ).length;

    const pendingCount =
        total - completed;


    const progress = total > 0
        ? Math.round(completed / total * 100)
        : 0;


    const visibleCombinations = onlyErrors

        ? combinations.filter(
            (item) =>
                results[item.id]?.status === "error"
        )

        : combinations;


    const buttonClass =
        "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50";

    const inputClass =
        "h-10 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary placeholder:text-placeholder outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 disabled:bg-muted";


    return (

        <section className="space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-6">

            {/* ЗАГОЛОВОК */}

            <div className="flex items-start gap-3">

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">

                    <Database size={22} />

                </div>

                <div>

                    <h2 className="text-lg font-semibold text-primary">
                        Firestore Index Tester
                    </h2>

                    <p className="mt-1 text-sm text-tertiary">

                        Автоматична перевірка індексів
                        та комбінацій фільтрів RBoard.

                    </p>

                </div>

            </div>


            {/* НАЛАШТУВАННЯ */}

            <div className="grid gap-3 rounded-xl border border-border bg-muted p-4 md:grid-cols-3">

                <div>

                    <label className="mb-1.5 block text-xs text-tertiary">
                        Режим перевірки
                    </label>

                    <select
                        value={mode}
                        disabled={running}
                        onChange={(event) =>
                            setMode(event.target.value)
                        }
                        className={inputClass}
                    >

                        <option value="all">
                            Усі типи
                        </option>

                        <option value="standard">
                            Звичайний користувач
                        </option>

                        <option value="real_estate">
                            Нерухомість
                        </option>

                        <option value="retail">
                            Магазин
                        </option>
                        <option value="home">
                            Головна сторінка сайту
                        </option>
                    </select>

                </div>


                <div>

                    <label className="mb-1.5 block text-xs text-tertiary">
                        {mode === "home"
                            ? "UID для тестування"
                            : "UID власника оголошень"}
                    </label>
                    <input
                        value={ownerUid}
                        disabled={running}
                        onChange={(event) =>
                            setOwnerUid(event.target.value)
                        }
                        placeholder="Поточний UID, якщо порожньо"
                        className={inputClass}
                    />

                </div>


                <div>

                    <label className="mb-1.5 block text-xs text-tertiary">
                        ID категорії товару
                    </label>

                    <input
                        value={categoryId}
                        disabled={running || mode === "home"}
                        onChange={(event) =>
                            setCategoryId(event.target.value)
                        }
                        placeholder="Необов’язково"
                        className={inputClass}
                    />

                </div>

            </div>


            {/* КНОПКИ КЕРУВАННЯ */}

            <div className="flex flex-wrap gap-2">

                <button
                    type="button"
                    onClick={handleStart}
                    disabled={running || disabled}
                    className={`${buttonClass} bg-brand text-on-brand hover:bg-brand-hover`}
                >

                    <Play size={15} />

                    Запустити перевірку

                </button>


                <button
                    type="button"
                    onClick={handleStop}
                    disabled={!running}
                    className={`${buttonClass} border border-danger-border bg-danger-soft text-danger hover:bg-danger/15`}
                >

                    <Square size={14} />

                    Зупинити

                </button>


                <button
                    type="button"
                    onClick={handleRetry}
                    disabled={
                        running ||
                        disabled ||
                        !errorCount
                    }
                    className={`${buttonClass} border border-accent-border bg-accent-soft text-accent hover:bg-accent/15`}
                >

                    <RefreshCw size={15} />

                    Повторити невдалі

                </button>


                <button
                    type="button"
                    onClick={handleContinue}
                    disabled={
                        running ||
                        disabled ||
                        !pendingCount
                    }
                    className={`${buttonClass} border border-border bg-surface text-secondary hover:bg-hover`}
                >

                    <Play size={14} />

                    Продовжити

                </button>


                <button
                    type="button"
                    onClick={handleExport}
                    disabled={!completed}
                    className={`${buttonClass} border border-border bg-surface text-secondary hover:bg-hover`}
                >

                    <Download size={15} />

                    JSON

                </button>

            </div>


            {/* ЗАГАЛЬНА СТАТИСТИКА */}

            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">

                {[

                    {
                        label: "Усього",
                        value: total,
                        color: "text-primary",
                    },

                    {
                        label: "Працюють",
                        value: successCount,
                        color: "text-success",
                    },

                    {
                        label: "Помилки",
                        value: errorCount,
                        color: "text-danger",
                    },

                    {
                        label: "Не перевірено",
                        value: pendingCount,
                        color: "text-tertiary",
                    },

                ].map((item) => (

                    <div
                        key={item.label}
                        className="rounded-xl border border-border bg-muted p-4"
                    >

                        <p className="text-xs text-tertiary">
                            {item.label}
                        </p>

                        <p className={`mt-1 text-2xl font-semibold ${item.color}`}>
                            {item.value}
                        </p>

                    </div>

                ))}

            </div>


            {/* ПРОГРЕС */}

            {total > 0 && (

                <div className="rounded-xl border border-border p-3">

                    <div className="mb-2 flex justify-between text-xs text-tertiary">

                        <span>

                            {running
                                ? "Виконується перевірка..."
                                : "Прогрес перевірки"}

                        </span>

                        <span>
                            {completed} / {total} · {progress}%
                        </span>

                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-hover">

                        <div
                            className="h-full rounded-full bg-brand transition-all duration-300"
                            style={{
                                width: `${progress}%`,
                            }}
                        />

                    </div>

                </div>

            )}


            {/* ЗАГАЛЬНА ПОМИЛКА */}

            {error && (

                <div className="flex items-start gap-2 rounded-xl border border-danger-border bg-danger-soft p-3 text-sm text-danger">

                    <AlertCircle
                        size={18}
                        className="shrink-0"
                    />

                    {error}

                </div>

            )}


            {/* ТАБЛИЦЯ РЕЗУЛЬТАТІВ */}

            {total > 0 && (

                <div className="overflow-hidden rounded-xl border border-border">

                    <div className="flex items-center justify-between gap-3 border-b border-border p-3">

                        <h3 className="text-sm font-medium text-secondary">
                            Результати перевірки
                        </h3>

                        <label className="flex cursor-pointer items-center gap-2 text-xs text-tertiary">

                            <input
                                type="checkbox"
                                checked={onlyErrors}
                                onChange={(event) =>
                                    setOnlyErrors(
                                        event.target.checked
                                    )
                                }
                                className="accent-brand"
                            />

                            Лише помилки

                        </label>

                    </div>


                    <div className="max-h-[600px] overflow-auto managed-listing-scroll">

                        <table className="w-full min-w-[700px] text-left text-xs">

                            <thead className="sticky top-0 z-10 border-b border-border bg-muted text-tertiary">

                                <tr>

                                    <th className="p-3 font-medium">
                                        №
                                    </th>

                                    <th className="p-3 font-medium">
                                        Комбінація
                                    </th>

                                    <th className="p-3 font-medium">
                                        Результат
                                    </th>

                                    <th className="p-3 font-medium">
                                        Час
                                    </th>

                                    <th className="p-3 font-medium">
                                        Дії
                                    </th>

                                </tr>

                            </thead>


                            <tbody className="divide-y divide-border">

                                {visibleCombinations.map((item) => {

                                    const result =
                                        results[item.id];

                                    const isSuccess =
                                        result?.status === "success";

                                    const isError =
                                        result?.status === "error";


                                    return (

                                        <tr
                                            key={item.id}
                                            className={

                                                isError
                                                    ? "bg-danger-soft/50"

                                                    : "transition hover:bg-hover"

                                            }
                                        >

                                            <td className="p-3 text-tertiary">
                                                {item.id}
                                            </td>


                                            <td className="max-w-sm p-3">

                                                <p className="font-medium text-secondary">
                                                    {item.label}
                                                </p>

                                                {isError && (

                                                    <p className="mt-1 break-words text-[11px] text-danger">

                                                        {result.code}

                                                    </p>

                                                )}

                                            </td>


                                            <td className="p-3">

                                                <div className="flex items-center gap-1.5 whitespace-nowrap">

                                                    {isSuccess ? (

                                                        <>

                                                            <CheckCircle2
                                                                size={15}
                                                                className="text-success"
                                                            />

                                                            <span className="text-success">

                                                                {result.message}

                                                            </span>

                                                        </>

                                                    ) : isError ? (

                                                        <>

                                                            <AlertCircle
                                                                size={15}
                                                                className="text-danger"
                                                            />

                                                            <span className="text-danger">

                                                                {result.indexUrl
                                                                    ? "Помилка індексу"
                                                                    : "Помилка"}

                                                            </span>

                                                        </>

                                                    ) : (

                                                        <>

                                                            <Clock3
                                                                size={15}
                                                                className="text-tertiary"
                                                            />

                                                            <span className="text-tertiary">
                                                                Не перевірено
                                                            </span>

                                                        </>

                                                    )}

                                                </div>

                                            </td>


                                            <td className="whitespace-nowrap p-3 text-tertiary">

                                                {result
                                                    ? `${result.duration} мс`
                                                    : "—"}

                                            </td>


                                            <td className="p-3">

                                                {result?.indexUrl ? (

                                                    <a
                                                        href={result.indexUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-accent-soft px-2 py-1.5 text-accent transition hover:bg-accent/15"
                                                    >

                                                        Створити індекс

                                                        <ExternalLink size={12} />

                                                    </a>

                                                ) : (

                                                    <span className="text-tertiary">
                                                        —
                                                    </span>

                                                )}


                                                {isError && (

                                                    <details className="mt-2 max-w-xs">

                                                        <summary className="cursor-pointer text-[11px] text-tertiary">

                                                            Деталі помилки

                                                        </summary>

                                                        <p className="mt-1 whitespace-pre-wrap break-all text-[11px] leading-5 text-danger">

                                                            {result.message}

                                                        </p>

                                                    </details>

                                                )}

                                            </td>

                                        </tr>

                                    );
                                })}

                            </tbody>

                        </table>


                        {visibleCombinations.length === 0 && (

                            <p className="p-8 text-center text-sm text-tertiary">

                                Помилок не знайдено.

                            </p>

                        )}

                    </div>

                </div>

            )}


            <p className="text-xs leading-5 text-tertiary">

                Перевірка використовує реальні запити
                Firestore з limit(1).
                Порожній результат вважається успішним.
                Дані оголошень не змінюються.

            </p>

        </section>

    );
};


export default FirestoreIndexTester;