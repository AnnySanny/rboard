import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";
import { useContest } from "../../context/ContestContext";
import { useState, useRef } from "react";
const mergeLevels = {
    1: {
        name: "Зелений",
        filter: "hue-rotate(260deg)",
    },
    2: {
        name: "Помаранчевий",
        filter: "hue-rotate(170deg)",
    },
    3: {
        name: "Фіолетовий",
        filter: "hue-rotate(60deg)",
    },
    4: {
        name: "Червоний",
        filter: "hue-rotate(140deg)",
    },
    5: {
        name: "Синій",
        filter: "none",
    },
};

const MergeChallenge = ({ onCollect, disabled }) => {
    const [items, setItems] = useState(
        () => Array(16).fill(1)
    );

    const [selected, setSelected] = useState(null);
    const [dragging, setDragging] = useState(null);

    const [message, setMessage] = useState(
        "Об'єднай два однакові чобітки!"
    );

    const gestureRef = useRef(null);
    const boardRef = useRef(null);

    const completed = items.includes(5);

    const mergeItems = (from, to) => {
        if (disabled || from === to) return;

        const first = items[from];
        const second = items[to];

        if (!first || !second || first !== second || first === 5) {
            setMessage("Об'єднувати можна лише однакові чобітки!");
            setSelected(null);
            return;
        }

        setItems((previous) =>
            previous.map((item, index) => {
                if (index === from) return null;
                if (index === to) return second + 1;

                return item;
            })
        );

        setSelected(null);

        setMessage(
              second + 1 === 5
                ? "Вітаємо! Натисни на синій чобіток, щоб забрати його!"
                : "Чудово! Продовжуй об'єднувати!"
        );
    };

    const handleSelect = async (index) => {
        if (disabled || !items[index]) return;

        if (items[index] === 5) {
            await onCollect();
            return;
        }

        if (selected === index) {
            setSelected(null);
            return;
        }

        if (selected === null) {
            setSelected(index);
            setMessage("Тепер обери чобіток такого самого кольору.");
            return;
        }

        mergeItems(selected, index);
    };

    const handlePointerDown = (event, index) => {
        if (
            disabled ||
            !event.isPrimary ||
            event.button !== 0
        ) {
            return;
        }

        gestureRef.current = {
            index,
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            moved: false,
        };

        event.currentTarget.setPointerCapture(
            event.pointerId
        );
    };

    const handlePointerMove = (event) => {
        const gesture = gestureRef.current;

        if (
            disabled ||
            !gesture ||
            gesture.pointerId !== event.pointerId ||
            items[gesture.index] === 5
        ) {
            return;
        }

        const distance = Math.hypot(
            event.clientX - gesture.startX,
            event.clientY - gesture.startY
        );

        if (distance > 8) {
            gesture.moved = true;
        }

        if (!gesture.moved) return;

        setDragging({
            index: gesture.index,
            level: items[gesture.index],
            x: event.clientX,
            y: event.clientY,
        });
    };

    const handlePointerUp = (event) => {
        const gesture = gestureRef.current;

        if (
            !gesture ||
            gesture.pointerId !== event.pointerId
        ) {
            return;
        }

        gestureRef.current = null;
        setDragging(null);

        if (disabled) return;

        if (!gesture.moved) {
            handleSelect(gesture.index);
            return;
        }

        const target = document
            .elementFromPoint(event.clientX, event.clientY)
            ?.closest("[data-merge-slot]");

        if (
            !target ||
            !boardRef.current?.contains(target)
        ) {
            return;
        }

        const targetIndex = Number(
            target.dataset.mergeSlot
        );

        mergeItems(gesture.index, targetIndex);
    };

    const cancelGesture = () => {
        gestureRef.current = null;
        setDragging(null);
    };

    return (
        <section className="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6 sm:pb-20">
            <div className="rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-4 shadow-sm sm:p-10">

                <div className="text-center">
                    <h2 className="text-2xl font-black text-primary sm:text-4xl">
                        Об'єднуй чобітки!
                    </h2>

                    <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-tertiary sm:text-base sm:leading-7">
                        Перетягуй чобіток до іншого чобітка
                        такого самого кольору або натискай
                        на них по черзі. Об'єднуй їх, поки
                        не отримаєш справжній синій чобіток!
                    </p>
                </div>

                <div className="mx-auto mt-6 flex max-w-md items-center justify-center gap-2 sm:gap-4">
                    {[1, 2, 3, 4].map((level) => (
                        <div
                            key={level}
                            className="flex items-center gap-2 sm:gap-4"
                        >
                            <img
                                src="/images/contest-boot.png"
                                alt={mergeLevels[level].name}
                                draggable={false}
                                style={{
                                    filter: mergeLevels[level].filter,
                                }}
                                className="h-8 w-8 object-contain sm:h-14 sm:w-14"
                            />

                            {level !== 4 && (
                                <span className="font-bold text-tertiary">
                                    →
                                </span>
                            )}
                        </div>
                    ))}
                </div>

                <div
                    ref={boardRef}
                    className="mx-auto mt-6 grid max-w-lg grid-cols-4 gap-2 rounded-3xl border border-blue-100 bg-blue-100/40 p-2 sm:gap-4 sm:p-5"
                >
                    {items.map((level, index) => (
                        <div
                            key={index}
                            data-merge-slot={index}
                            className={`relative flex aspect-square min-w-0 items-center justify-center rounded-2xl border-2 transition-colors ${selected === index
                                ? "border-blue-500 bg-blue-100"
                                : level
                                    ? "border-white bg-white shadow-sm"
                                    : "border-dashed border-blue-200 bg-white/30"
                                }`}
                        >
                            {level && (
                                <button
                                    type="button"
                                    disabled={disabled}
                                    onPointerDown={(event) =>
                                        handlePointerDown(event, index)
                                    }
                                    onPointerMove={handlePointerMove}
                                    onPointerUp={handlePointerUp}
                                    onPointerCancel={cancelGesture}
                                    onLostPointerCapture={cancelGesture}
                                    onClick={(event) => {
                                        if (event.detail === 0) {
                                            handleSelect(index);
                                        }
                                    }}
                                    aria-label={`${mergeLevels[level].name} чобіток, рівень ${level}`}
                                    aria-pressed={selected === index}
                                    className={`relative flex h-full w-full touch-none select-none items-center justify-center rounded-2xl p-1.5 outline-none focus-visible:ring-4 focus-visible:ring-blue-400 sm:p-3 ${level === 4
                                        ? "cursor-pointer motion-safe:animate-pulse"
                                        : "cursor-grab active:cursor-grabbing"
                                        } ${dragging?.index === index
                                            ? "opacity-25"
                                            : ""
                                        }`}
                                >
                                    <img
                                        src="/images/contest-boot.png"
                                        alt=""
                                        draggable={false}
                                        style={{
                                            filter: mergeLevels[level].filter,
                                        }}
                                        className="pointer-events-none h-full w-full object-contain drop-shadow-md"
                                    />

                                    <span className="pointer-events-none absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[10px] font-black text-secondary sm:h-6 sm:w-6 sm:text-xs">
                                        {level}
                                    </span>
                                </button>
                            )}
                        </div>
                    ))}
                </div>

                {dragging && (
                    <div
                        className="pointer-events-none fixed z-[120] h-20 w-20 -translate-x-1/2 -translate-y-1/2 sm:h-28 sm:w-28"
                        style={{
                            left: dragging.x,
                            top: dragging.y,
                        }}
                    >
                        <img
                            src="/images/contest-boot.png"
                            alt=""
                            draggable={false}
                            style={{
                                filter: mergeLevels[dragging.level].filter,
                            }}
                            className="h-full w-full object-contain drop-shadow-xl"
                        />
                    </div>
                )}

                <div className="mt-6 text-center">
                    <p
                        aria-live="polite"
                        className={`text-sm font-bold sm:text-base ${completed
                            ? "text-emerald-600"
                            : "text-accent"
                            }`}
                    >
                        {disabled ? "Зачекай..." : message}
                    </p>

                    <p className="mt-2 text-xs text-tertiary">
                        Залишилося чобітків: {items.filter(Boolean).length}
                    </p>
                </div>

            </div>
        </section>
    );
};
const Rules = () => {
    const {
        canCollectBoots,
        hasFound,
        claimItem,
        claimingBootId,
    } = useContest();
    const allowedItems = [
        "Продаж та купівля звичайних товарів",
        "Пропозиції послуг і пошук спеціалістів",
        "Оголошення про оренду житла та нерухомості",
        "Пошук роботи та пропозиції роботи",
        "Локальні оголошення для жителів Рахова та району",
        "Інші законні пропозиції, що не порушують правила сервісу",
    ];

    const prohibitedItems = [
        "Незаконні товари, послуги або пропозиції",
        "Наркотичні та психотропні речовини",
        "Зброя, боєприпаси, вибухові речовини та небезпечні предмети",
        "Підроблені документи, гроші та інші незаконні матеріали",
        "Шахрайські пропозиції та спроби введення користувачів в оману",
        "Порнографічний або відверто сексуальний контент",
        "Матеріали, що пропагують насильство, жорстокість або незаконну діяльність",
        "Оголошення, що порушують права інших осіб або чинне законодавство",
    ];

    return (
        <div className="flex min-h-screen flex-col bg-page">
            <Navbar />

            <main className="flex-1">
                {/* Заголовок */}
                <section className="border-b border-border bg-surface">
                    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
                        <h1 className="mt-3 max-w-4xl text-4xl font-black tracking-tight text-primary sm:text-5xl">
                            Правила використання сервісу
                        </h1>

                        <p className="mt-6 max-w-3xl text-lg leading-8 text-secondary">
                            RBoard створений для зручного та безпечного
                            розміщення локальних оголошень. Користуючись
                            платформою, ви погоджуєтесь дотримуватися цих
                            правил та поважати інших користувачів.
                        </p>
                    </div>
                </section>

                {/* Основні правила */}
                <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
                    <div className="grid gap-6 lg:grid-cols-2">
                        {/* Дозволено */}
                        <div className="rounded-3xl border border-success-border bg-success-soft p-8 shadow-card">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-success/15 text-success">
                                <svg
                                    className="h-6 w-6"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M20 6 9 17l-5-5" />
                                </svg>
                            </div>

                            <h2 className="mt-6 text-2xl font-black text-primary">
                                Що можна публікувати
                            </h2>

                            <p className="mt-3 leading-7 text-secondary">
                                На платформі дозволено розміщувати
                                добросовісні та законні оголошення.
                            </p>

                            <ul className="mt-6 space-y-4">
                                {allowedItems.map((item) => (
                                    <li
                                        key={item}
                                        className="flex gap-3 text-secondary"
                                    >
                                        <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success/15 text-xs font-bold text-success">
                                            ✓
                                        </span>

                                        <span className="leading-6">
                                            {item}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Заборонено */}
                        <div className="rounded-3xl border border-danger-border bg-danger-soft p-8 shadow-card">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-danger/15 text-danger">
                                <svg
                                    className="h-6 w-6"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                >
                                    <path d="M18 6 6 18" />
                                    <path d="m6 6 12 12" />
                                </svg>
                            </div>

                            <h2 className="mt-6 text-2xl font-black text-primary">
                                Що заборонено
                            </h2>

                            <p className="mt-3 leading-7 text-secondary">
                                Оголошення не повинні містити незаконний,
                                небезпечний або неприйнятний контент.
                            </p>

                            <ul className="mt-6 space-y-4">
                                {prohibitedItems.map((item) => (
                                    <li
                                        key={item}
                                        className="flex gap-3 text-secondary"
                                    >
                                        <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-danger/15 text-xs font-bold text-danger">
                                            ×
                                        </span>

                                        <span className="leading-6">
                                            {item}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </section>
                {canCollectBoots && !hasFound("b8v3k7n5r2") && (
                    <MergeChallenge
                        onCollect={() => claimItem("b8v3k7n5r2")}
                        disabled={Boolean(claimingBootId)}
                    />
                )}
                {/* Спілкування */}
                <section className="border-y border-border bg-surface">
                    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
                        <div className="max-w-3xl">
                            <span className="text-sm font-bold uppercase tracking-widest text-accent">
                                Спілкування
                            </span>

                            <h2 className="mt-3 text-3xl font-black tracking-tight text-primary sm:text-4xl">
                                Поважайте інших користувачів
                            </h2>

                            <p className="mt-5 text-lg leading-8 text-secondary">
                                Забороняються образи, погрози, приниження,
                                переслідування та інша агресивна поведінка
                                щодо інших користувачів.
                            </p>

                            <p className="mt-4 text-lg leading-8 text-secondary">
                                Не допускаються висловлювання, спрямовані
                                на розпалювання ненависті або ворожнечі,
                                а також дискримінаційні та принизливі
                                матеріали.
                            </p>
                        </div>
                    </div>
                </section>

                {/* Контент 18+ */}
                <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
                    <div className="overflow-hidden rounded-[32px] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-amber-50 shadow-card dark:border-warning-border dark:from-warning-soft dark:via-surface dark:to-warning-soft">
                        <div className="p-8 sm:p-10 lg:p-12">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-600 dark:bg-warning/15 dark:text-warning">
                                <span className="text-base font-black">
                                    18+
                                </span>
                            </div>

                            <h2 className="mt-6 text-3xl font-black tracking-tight text-primary">
                                Еротичний та неприйнятний контент
                            </h2>

                            <p className="mt-5 max-w-4xl text-lg leading-8 text-secondary">
                                На RBoard заборонено публікувати
                                порнографічні матеріали, відверто сексуальні
                                зображення або відео, пропозиції сексуальних
                                послуг та інший контент сексуального
                                характеру, який не відповідає призначенню
                                платформи.
                            </p>

                            <p className="mt-4 max-w-4xl text-lg leading-8 text-secondary">
                                Категорично заборонений будь-який сексуальний
                                або експлуатаційний контент за участю
                                неповнолітніх.
                            </p>
                        </div>
                    </div>
                </section>

                {/* Чесність оголошень */}
                <section className="border-y border-border bg-surface">
                    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
                        <div className="grid gap-8 lg:grid-cols-3">
                            <div>
                                <span className="text-sm font-bold uppercase tracking-widest text-accent">
                                    Безпека
                                </span>

                                <h2 className="mt-3 text-3xl font-black tracking-tight text-primary">
                                    Будьте чесними
                                </h2>
                            </div>

                            <div className="lg:col-span-2">
                                <p className="text-lg leading-8 text-secondary">
                                    Інформація в оголошенні повинна
                                    відповідати дійсності. Не вводьте інших
                                    користувачів в оману щодо товару,
                                    послуги, ціни, стану речі або інших
                                    важливих характеристик.
                                </p>

                                <p className="mt-4 text-lg leading-8 text-secondary">
                                    Заборонено видавати себе за іншу особу,
                                    використовувати чужі персональні дані
                                    без дозволу, створювати фальшиві
                                    пропозиції або використовувати сервіс
                                    для шахрайства.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Модерація */}
                <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
                    <div className="relative rounded-[32px] bg-slate-950 px-7 py-10 text-white dark:bg-elevated dark:text-primary dark:ring-1 dark:ring-inset dark:ring-border sm:px-10 lg:px-14 lg:py-14">

                        {canCollectBoots && !hasFound("j5v9r2m8q4") && (
                            <button
                                type="button"
                                disabled={Boolean(claimingBootId)}
                                onClick={() => claimItem("j5v9r2m8q4")}
                                aria-label="Забрати чобіток"
                                className="absolute right-4 top-3 z-10 h-12 w-12 cursor-pointer transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50 sm:right-6 sm:top-5 sm:h-20 sm:w-20"
                            >
                                <img
                                    src="/images/contest-boot.png"
                                    alt=""
                                    draggable={false}
                                    className="h-full w-full object-contain drop-shadow-lg"
                                />
                            </button>
                        )}
                        <span className="text-sm font-bold uppercase tracking-widest text-blue-400 dark:text-accent">
                            Модерація
                        </span>

                        <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
                            Порушення правил
                        </h2>

                        <p className="mt-5 max-w-4xl text-lg leading-8 text-slate-300 dark:text-secondary">
                            Оголошення, які порушують правила RBoard,
                            можуть бути відхилені під час модерації або
                            видалені після публікації.
                        </p>

                        <p className="mt-4 max-w-4xl text-lg leading-8 text-slate-300 dark:text-secondary">
                            У разі систематичних або серйозних порушень
                            доступ користувача до окремих можливостей
                            сервісу або до облікового запису може бути
                            обмежено.
                        </p>
                    </div>
                </section>

                {/* Відповідальність */}
                <section className="border-t border-border bg-surface">
                    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
                        <h2 className="text-3xl font-black tracking-tight text-primary">
                            Відповідальність користувачів
                        </h2>

                        <p className="mt-5 max-w-4xl text-lg leading-8 text-secondary">
                            Користувач самостійно відповідає за зміст
                            опублікованих оголошень, достовірність наданої
                            інформації та домовленості з іншими
                            користувачами.
                        </p>

                        <p className="mt-4 max-w-4xl text-lg leading-8 text-secondary">
                            RBoard є платформою для розміщення оголошень і
                            не є стороною домовленостей між продавцем,
                            покупцем, замовником або виконавцем послуг.
                            Перед передачею коштів або особистої інформації
                            рекомендуємо перевіряти пропозицію та
                            співрозмовника.
                        </p>

                        <div className="mt-10 rounded-2xl border border-accent-border bg-accent-soft p-6">
                            <p className="font-semibold leading-7 text-blue-900 dark:text-accent">
                                Користуючись RBoard, ви підтверджуєте, що
                                ознайомилися з цими правилами та
                                погоджуєтесь їх дотримуватися.
                            </p>
                        </div>
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
};

export default Rules;