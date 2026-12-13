import { Link, Navigate } from "react-router-dom";

import {
    LoaderCircle,
    AlertCircle,
    ArrowUpRight,
    Instagram,
    UserRound,
    Pencil,
    MessageCircle,
    Save,
} from "lucide-react";
import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";
import ContestFirstBoot from "../../components/contest/ContestFirstBoot";
import { useContest } from "../../context/ContestContext";
import ContestLeaderboard from "../../components/contest/ContestLeaderboard";
import backgroundImage from "../../image/contest-background.png";


const Contest = () => {
    const {
        contest,
        loading,
        error,
        isSynced,
        isContestEnabled,
    } = useContest();

    if (error) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-page px-4">
                <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-8 text-center shadow-card">
                    <AlertCircle className="mx-auto h-10 w-10 text-danger" />

                    <h1 className="mt-4 text-xl font-black text-primary">
                        Не вдалося завантажити конкурс
                    </h1>

                    <p className="mt-2 text-sm text-tertiary">
                        {error}
                    </p>

                    <Link
                        to="/"
                        className="mt-6 inline-flex rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white"
                    >
                        На головну
                    </Link>
                </div>
            </div>
        );
    }

    if (loading || !isSynced) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-page">
                <LoaderCircle className="h-9 w-9 animate-spin text-accent" />

                <p className="text-sm font-medium text-tertiary">
                    Завантаження конкурсу...
                </p>
            </div>
        );
    }

    if (!contest || !isContestEnabled) {
        return <Navigate to="/" replace />;
    }

    return (
        <div className="flex min-h-screen flex-col bg-page">
            <Navbar />

            <main className="flex-1">

                {/* Головний банер */}

                <section
                    className="relative flex min-h-[360px] items-center justify-center bg-cover bg-center bg-no-repeat sm:min-h-[430px] md:min-h-[500px] md:bg-fixed"
                    style={{
                        backgroundImage: `url(${backgroundImage})`,
                    }}
                >
                    <div className="absolute inset-0 bg-slate-950/50" />

                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-slate-950/40" />

                    <div className="relative z-10 mx-auto max-w-5xl px-5 py-12 text-center sm:px-6">

                        <span className="text-xs font-bold uppercase tracking-widest text-blue-200 sm:text-sm">
                            Святковий конкурс
                        </span>

                        <h1 className="mt-4 break-words text-4xl font-black tracking-tight text-white sm:text-6xl md:text-7xl">
                            Конкурс RBoard до дня святого Миколая
                        </h1>
                        <h1 className="mt-4 break-words text-4xl font-black tracking-tight text-white sm:text-6xl md:text-7xl">
                            05.12-19.12
                        </h1>
                    </div>
                </section>

                {/* Правила конкурсу */}

                <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">

                    <div className="text-center">
                        <span className="text-xs font-bold uppercase tracking-widest text-accent sm:text-sm">
                            Умови участі
                        </span>

                        <h2 className="mt-3 text-3xl font-black tracking-tight text-primary sm:text-5xl">
                            Правила конкурсу
                        </h2>

                        <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-tertiary sm:text-lg">
                            Ознайомтеся з правилами перед початком пошуків.
                        </p>
                    </div>
                    <div className="mx-auto mt-8 max-w-4xl space-y-4 sm:mt-12">


                        {/* Правило 1 */}
                        <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4 shadow-card sm:gap-6 sm:rounded-3xl sm:p-7">

                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-black text-white sm:h-12 sm:w-12 sm:text-xl">
                                1
                            </span>

                            <div className="flex min-w-0 flex-1 flex-col gap-4 md:flex-row md:items-start md:gap-6">

                                {/* Текст правила */}
                                <div className="min-w-0 flex-1">

                                    <h3 className="text-base font-bold text-primary sm:text-xl">
                                        Підпишіться на нас та наших партнерів
                                    </h3>

                                    <p className="mt-1.5 text-sm leading-6 text-secondary sm:mt-2 sm:text-lg sm:leading-7">
                                        Підпишіться на офіційну сторінку RBoard
                                        в Instagram та на сторінки наших партнерів
                                        у соціальних мережах. Це обов’язкова умова
                                        участі в конкурсі.
                                    </p>

                                </div>

                                {/* Соціальні мережі RBoard та партнерів */}
                                <div className="flex w-full shrink-0 flex-col gap-2 md:w-[280px] lg:w-[320px]">

                                    {/* RBoard — Instagram */}
                                    <a
                                        href="https://www.instagram.com/rakhivboard/"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group flex items-center gap-3 rounded-xl border border-pink-100 bg-pink-50 dark:border-pink-500/25 dark:bg-pink-500/10 p-3 transition hover:border-pink-200 dark:hover:border-pink-500/40 hover:bg-pink-100 dark:hover:bg-pink-500/20"
                                    >
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 text-white">
                                            <Instagram className="h-5 w-5" />
                                        </span>

                                        <span className="min-w-0 flex-1">

                                            <span className="block text-sm font-bold text-pink-700 dark:text-pink-300">
                                                RBoard
                                            </span>

                                            <span className="block truncate text-xs text-pink-600 dark:text-pink-300">
                                                Instagram · @rakhivboard
                                            </span>

                                        </span>

                                        <ArrowUpRight className="h-4 w-4 shrink-0 text-pink-500 dark:text-pink-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                                    </a>

                                    {/* ALPA — Instagram */}
                                    <a
                                        href="https://www.instagram.com/alpacosmetics/"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group flex items-center gap-3 rounded-xl border border-border bg-muted p-3 transition hover:border-pink-200 dark:hover:border-pink-500/40 hover:bg-pink-50 dark:hover:bg-pink-500/10"
                                    >
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 text-white">
                                            <Instagram className="h-5 w-5" />
                                        </span>

                                        <span className="min-w-0 flex-1">

                                            <span className="block text-sm font-bold text-primary">
                                                ALPA Cosmetics
                                            </span>

                                            <span className="block truncate text-xs text-tertiary">
                                                Instagram · @alpacosmetics
                                            </span>

                                        </span>

                                        <ArrowUpRight className="h-4 w-4 shrink-0 text-tertiary transition group-hover:text-pink-600 dark:group-hover:text-pink-300" />
                                    </a>

                                    {/* TikTok партнерів */}
                                    {[
                                        {
                                            name: "Рахів Продаж Нерухомості",
                                            username: "@prodaz.neruhomosti.rahiv",
                                            url: "https://www.tiktok.com/@prodaz.neruhomosti.rahiv",
                                        },
                                    ].map((partner) => (
                                        <a
                                            key={partner.username}
                                            href={partner.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="group flex items-center gap-3 rounded-xl border border-border bg-muted p-3 transition hover:border-border-strong hover:bg-hover"
                                        >
                                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-white">

                                                <svg
                                                    viewBox="0 0 24 24"
                                                    fill="currentColor"
                                                    className="h-5 w-5"
                                                    aria-hidden="true"
                                                >
                                                    <path d="M19.589 6.686a4.793 4.793 0 0 1-3.77-4.245V2h-3.445v13.672a2.896 2.896 0 1 1-2-2.75V9.4a6.329 6.329 0 1 0 5.445 6.268V8.744a8.182 8.182 0 0 0 4.773 1.526V6.824a4.79 4.79 0 0 1-1.003-.138Z" />
                                                </svg>

                                            </span>

                                            <span className="min-w-0 flex-1">

                                                <span className="block text-sm font-bold text-primary">
                                                    {partner.name}
                                                </span>

                                                <span className="block truncate text-xs text-tertiary">
                                                    TikTok · {partner.username}
                                                </span>

                                            </span>

                                            <ArrowUpRight className="h-4 w-4 shrink-0 text-tertiary transition group-hover:text-primary" />

                                        </a>
                                    ))}

                                </div>

                            </div>

                        </div>

                        {/* Правило 2 */}
                        <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4 shadow-card sm:gap-6 sm:rounded-3xl sm:p-7">

                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-black text-white sm:h-12 sm:w-12 sm:text-xl">
                                2
                            </span>

                            <div className="flex min-w-0 flex-1 flex-col gap-4 md:flex-row md:items-center md:gap-6">

                                {/* Текст правила */}
                                <div className="min-w-0 flex-1">

                                    <h3 className="text-base font-bold text-primary sm:text-xl">
                                        Поширте конкурс та позначте друга
                                    </h3>

                                    <p className="mt-1.5 text-sm leading-6 text-secondary sm:mt-2 sm:text-lg sm:leading-7">
                                        Поширте конкурсний допис з офіційної
                                        сторінки RBoard в Instagram у своїх сторіс
                                        та позначте щонайменше одного друга
                                        в коментарях під цим дописом.
                                    </p>

                                </div>

                                {/* Instagram RBoard */}
                                <a
                                    href="https://www.instagram.com/rakhivboard/"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group flex w-full shrink-0 items-center gap-3 rounded-xl border border-pink-100 bg-pink-50 dark:border-pink-500/25 dark:bg-pink-500/10 p-3 transition hover:border-pink-200 dark:hover:border-pink-500/40 hover:bg-pink-100 dark:hover:bg-pink-500/20 sm:p-4 md:w-[280px] lg:w-[320px]"
                                >
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 text-white sm:h-11 sm:w-11">
                                        <Instagram className="h-5 w-5 sm:h-6 sm:w-6" />
                                    </span>

                                    <span className="min-w-0 flex-1">

                                        <span className="block text-sm font-bold text-pink-700 dark:text-pink-300 sm:text-base">
                                            RBoard
                                        </span>

                                        <span className="block truncate text-xs text-pink-600 dark:text-pink-300">
                                            Instagram · @rakhivboard
                                        </span>

                                    </span>

                                    <ArrowUpRight className="h-4 w-4 shrink-0 text-pink-500 dark:text-pink-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />

                                </a>

                            </div>

                        </div>

                        {/* Правило 3 */}
                        <div className="rounded-xl border border-border bg-surface p-4 shadow-card sm:rounded-3xl sm:p-7">

                            <div className="flex items-start gap-3 sm:gap-6">

                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-black text-white sm:h-12 sm:w-12 sm:text-xl">
                                    3
                                </span>

                                <div className="min-w-0 flex-1">

                                    <h3 className="text-base font-bold text-primary sm:text-xl">
                                        Додайте свій Instagram до профілю
                                    </h3>

                                    <p className="mt-1.5 text-sm leading-6 text-secondary sm:mt-2 sm:text-lg sm:leading-7">
                                        Вкажіть свій нікнейм в Instagram у профілі RBoard.
                                        Це необхідно для перевірки виконання умов конкурсу
                                        та підтвердження вашої участі.
                                    </p>

                                </div>

                            </div>

                            {/* Покрокова інструкція */}
                            <div className="mt-5 grid grid-cols-1 gap-3 sm:mt-6 sm:grid-cols-2">

                                {[
                                    {
                                        icon: UserRound,
                                        title: "Відкрийте свій профіль",
                                        description:
                                            "У верхньому меню сайту оберіть «Профіль».",
                                    },
                                    {
                                        icon: Pencil,
                                        title: "Редагуйте профіль",
                                        description:
                                            "Натисніть на іконку олівця біля інформації про ваш профіль.",
                                    },
                                    {
                                        icon: MessageCircle,
                                        title: "Додайте Instagram",
                                        description:
                                            "Перейдіть до розділу «Додаткові способи зв’язку», оберіть Instagram та введіть свій нікнейм.",
                                    },
                                    {
                                        icon: Save,
                                        title: "Збережіть зміни",
                                        description:
                                            "Перевірте правильність нікнейму та збережіть зміни у профілі.",
                                    },
                                ].map((step, index) => (
                                    <div
                                        key={index}
                                        className="flex items-start gap-3 rounded-xl border border-border bg-muted p-3 sm:p-4"
                                    >

                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent-border bg-surface text-accent">
                                            <step.icon className="h-5 w-5" />
                                        </span>

                                        <div className="min-w-0 flex-1">

                                            <span className="text-[10px] font-semibold uppercase tracking-wider text-accent">
                                                Крок {index + 1}
                                            </span>

                                            <h4 className="mt-0.5 text-sm font-semibold text-primary sm:text-base">
                                                {step.title}
                                            </h4>

                                            <p className="mt-1 text-xs leading-5 text-tertiary sm:text-sm sm:leading-6">
                                                {step.description}
                                            </p>

                                        </div>

                                    </div>
                                ))}

                            </div>

                            {/* Приклад та перехід до профілю */}
                            <div className="mt-4 flex flex-col gap-3 rounded-xl border border-pink-100 bg-pink-50 dark:border-pink-500/25 dark:bg-pink-500/10 p-3 sm:mt-5 sm:flex-row sm:items-center sm:justify-between sm:p-4">

                                <div className="flex min-w-0 items-center gap-3">

                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 text-white sm:h-11 sm:w-11">
                                        <Instagram className="h-5 w-5" />
                                    </span>

                                    <div className="min-w-0">

                                        <p className="text-xs text-pink-600 dark:text-pink-300">
                                            Приклад нікнейму
                                        </p>

                                        <p className="text-sm font-semibold text-pink-700 dark:text-pink-300 sm:text-base">
                                            @your_username
                                        </p>

                                    </div>

                                </div>

                                <Link
                                    to="/user/profile"
                                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-medium text-white transition hover:bg-brand-hover"
                                >
                                    Перейти до профілю
                                    <ArrowUpRight className="h-4 w-4" />
                                </Link>

                            </div>

                        </div>
                        {/* Правило 3 */}
                        <div className="rounded-xl border border-border bg-surface p-4 shadow-card sm:rounded-3xl sm:p-7">

                            {/* Номер та текст правила */}
                            <div className="flex items-start gap-3 sm:gap-6">

                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-black text-white sm:h-12 sm:w-12 sm:text-xl">
                                    4
                                </span>

                                <div className="min-w-0 flex-1">

                                    <h3 className="text-base font-bold text-primary sm:text-xl">
                                        Знаходьте святкові чобітки
                                    </h3>

                                    <p className="mt-1.5 text-sm leading-6 text-secondary sm:mt-2 sm:text-lg sm:leading-7">
                                        Авторизуйтеся або зареєструйтеся на RBoard
                                        та користуйтеся платформою. На сайті приховано
                                        {" "}{contest.totalBoots} святкових чобітків,
                                        які можуть бути будь-де!
                                    </p>

                                    <p className="mt-2 text-sm leading-6 text-secondary sm:mt-3 sm:text-lg sm:leading-7">
                                        Ось так виглядає святковий чобіток:
                                    </p>

                                </div>

                            </div>

                            {/* Чобіток по центру всієї картки */}
                            <div className="mt-4 flex w-full justify-center sm:mt-6">
                                <ContestFirstBoot />
                            </div>

                        </div>

                        {/* Заборонені дії */}
                        <details className="group rounded-xl border border-danger-border bg-danger-soft sm:rounded-3xl">

                            <summary className="flex cursor-pointer select-none list-none items-center gap-3 p-4 sm:p-7 [&::-webkit-details-marker]:hidden">

                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-danger/15 text-lg font-black text-danger sm:h-12 sm:w-12 sm:text-2xl">
                                    !
                                </span>

                                <h3 className="min-w-0 flex-1 text-sm font-black leading-5 text-danger sm:text-xl sm:leading-7">
                                    Під час конкурсу заборонено
                                </h3>

                                <svg
                                    className="h-4 w-4 shrink-0 text-danger transition-transform duration-300 group-open:rotate-180 sm:h-5 sm:w-5"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="m6 9 6 6 6-6" />
                                </svg>

                            </summary>

                            <div className="px-4 pb-4 sm:px-7 sm:pb-7">

                                <div className="border-t border-danger-border pt-4 sm:pt-5">

                                    <ul className="list-disc space-y-2 pl-4 text-sm leading-6 text-secondary marker:text-danger sm:space-y-3 sm:pl-5 sm:text-base sm:leading-7">

                                        <li>
                                            Використовувати ботів, скрипти, сторонні програми
                                            та інші автоматизовані засоби пошуку чобітків.
                                        </li>

                                        <li>
                                            Використовувати інструменти розробника, вихідний
                                            код сайту або прямі серверні запити для пошуку
                                            чобітків чи зарахування знахідок.
                                        </li>

                                        <li>
                                            Створювати або використовувати декілька облікових
                                            записів для участі в конкурсі однією особою.
                                        </li>

                                        <li>
                                            Використовувати помилки та вразливості сайту
                                            для отримання переваги над іншими учасниками.
                                        </li>

                                        <li>
                                            Публічно поширювати місця розташування прихованих
                                            чобітків або передавати їх іншим учасникам.
                                        </li>

                                        <li>
                                            Накручувати результати, підробляти виконання
                                            умов конкурсу або іншим способом порушувати
                                            принципи чесної участі.
                                        </li>

                                    </ul>

                                    <div className="mt-4 border-t border-danger-border pt-4 sm:mt-5 sm:pt-5">
                                        <p className="text-xs font-semibold leading-5 text-danger sm:text-base sm:leading-7">
                                            Адміністрація RBoard залишає за собою право
                                            перевіряти результати учасників та виконання
                                            всіх умов конкурсу. У разі виявлення порушень
                                            учасник може бути дискваліфікований, а його
                                            результати — анульовані.
                                        </p>
                                    </div>

                                </div>

                            </div>

                        </details>

                    </div>
                </section>
                {/* Таблиця лідерів */}
                <ContestLeaderboard />

            </main>

            <Footer />
        </div>
    );
};

export default Contest;