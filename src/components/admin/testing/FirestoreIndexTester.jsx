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
            generateFilterCombinations({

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
        "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50";


    return (

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">

            {/* ЗАГОЛОВОК */}

            <div className="flex items-start gap-3">

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2861ed]">

                    <Database size={22} />

                </div>

                <div>

                    <h2 className="text-lg font-semibold text-slate-800">
                        Firestore Index Tester
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">

                        Автоматична перевірка індексів
                        та комбінацій фільтрів RBoard.

                    </p>

                </div>

            </div>


            {/* НАЛАШТУВАННЯ */}

            <div className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 md:grid-cols-3">

                <div>

                    <label className="mb-1.5 block text-xs text-slate-500">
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

                    </select>

                </div>


                <div>

                    <label className="mb-1.5 block text-xs text-slate-500">
                        UID власника оголошень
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

                    <label className="mb-1.5 block text-xs text-slate-500">
                        ID категорії товару
                    </label>

                    <input
                        value={categoryId}
                        disabled={running}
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
                    className={`${buttonClass} bg-[#2861ed] text-white hover:bg-blue-700`}
                >

                    <Play size={15} />

                    Запустити перевірку

                </button>


                <button
                    type="button"
                    onClick={handleStop}
                    disabled={!running}
                    className={`${buttonClass} border border-red-100 bg-red-50 text-red-600 hover:bg-red-100`}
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
                    className={`${buttonClass} border border-blue-100 bg-blue-50 text-[#2861ed] hover:bg-blue-100`}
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
                    className={`${buttonClass} border border-slate-200 bg-white text-slate-600 hover:bg-slate-50`}
                >

                    <Play size={14} />

                    Продовжити

                </button>


                <button
                    type="button"
                    onClick={handleExport}
                    disabled={!completed}
                    className={`${buttonClass} border border-slate-200 bg-white text-slate-600 hover:bg-slate-50`}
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
                        color: "text-slate-800",
                    },

                    {
                        label: "Працюють",
                        value: successCount,
                        color: "text-emerald-600",
                    },

                    {
                        label: "Помилки",
                        value: errorCount,
                        color: "text-red-500",
                    },

                    {
                        label: "Не перевірено",
                        value: pendingCount,
                        color: "text-slate-400",
                    },

                ].map((item) => (

                    <div
                        key={item.label}
                        className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                    >

                        <p className="text-xs text-slate-500">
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

                <div className="rounded-xl border border-slate-100 p-3">

                    <div className="mb-2 flex justify-between text-xs text-slate-500">

                        <span>

                            {running
                                ? "Виконується перевірка..."
                                : "Прогрес перевірки"}

                        </span>

                        <span>
                            {completed} / {total} · {progress}%
                        </span>

                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">

                        <div
                            className="h-full rounded-full bg-[#2861ed] transition-all duration-300"
                            style={{
                                width: `${progress}%`,
                            }}
                        />

                    </div>

                </div>

            )}


            {/* ЗАГАЛЬНА ПОМИЛКА */}

            {error && (

                <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">

                    <AlertCircle
                        size={18}
                        className="shrink-0"
                    />

                    {error}

                </div>

            )}


            {/* ТАБЛИЦЯ РЕЗУЛЬТАТІВ */}

            {total > 0 && (

                <div className="overflow-hidden rounded-xl border border-slate-200">

                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-3">

                        <h3 className="text-sm font-medium text-slate-700">
                            Результати перевірки
                        </h3>

                        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-500">

                            <input
                                type="checkbox"
                                checked={onlyErrors}
                                onChange={(event) =>
                                    setOnlyErrors(
                                        event.target.checked
                                    )
                                }
                                className="accent-[#2861ed]"
                            />

                            Лише помилки

                        </label>

                    </div>


                    <div className="max-h-[600px] overflow-auto">

                        <table className="w-full min-w-[700px] text-left text-xs">

                            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-500">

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


                            <tbody className="divide-y divide-slate-100">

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
                                                    ? "bg-red-50/50"

                                                    : "transition hover:bg-slate-50"

                                            }
                                        >

                                            <td className="p-3 text-slate-400">
                                                {item.id}
                                            </td>


                                            <td className="max-w-sm p-3">

                                                <p className="font-medium text-slate-700">
                                                    {item.label}
                                                </p>

                                                {isError && (

                                                    <p className="mt-1 break-words text-[11px] text-red-500">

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
                                                                className="text-emerald-500"
                                                            />

                                                            <span className="text-emerald-600">

                                                                {result.message}

                                                            </span>

                                                        </>

                                                    ) : isError ? (

                                                        <>

                                                            <AlertCircle
                                                                size={15}
                                                                className="text-red-500"
                                                            />

                                                            <span className="text-red-500">

                                                                {result.indexUrl
                                                                    ? "Помилка індексу"
                                                                    : "Помилка"}

                                                            </span>

                                                        </>

                                                    ) : (

                                                        <>

                                                            <Clock3
                                                                size={15}
                                                                className="text-slate-400"
                                                            />

                                                            <span className="text-slate-400">
                                                                Не перевірено
                                                            </span>

                                                        </>

                                                    )}

                                                </div>

                                            </td>


                                            <td className="whitespace-nowrap p-3 text-slate-400">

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
                                                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-blue-50 px-2 py-1.5 text-[#2861ed] transition hover:bg-blue-100"
                                                    >

                                                        Створити індекс

                                                        <ExternalLink size={12} />

                                                    </a>

                                                ) : (

                                                    <span className="text-slate-300">
                                                        —
                                                    </span>

                                                )}


                                                {isError && (

                                                    <details className="mt-2 max-w-xs">

                                                        <summary className="cursor-pointer text-[11px] text-slate-500">

                                                            Деталі помилки

                                                        </summary>

                                                        <p className="mt-1 whitespace-pre-wrap break-all text-[11px] leading-5 text-red-500">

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

                            <p className="p-8 text-center text-sm text-slate-400">

                                Помилок не знайдено.

                            </p>

                        )}

                    </div>

                </div>

            )}


            <p className="text-xs leading-5 text-slate-400">

                Перевірка використовує реальні запити
                Firestore з limit(1).
                Порожній результат вважається успішним.
                Дані оголошень не змінюються.

            </p>

        </section>

    );
};


export default FirestoreIndexTester;