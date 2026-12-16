import { useEffect, useId, useRef, useState } from "react";
import {
    getUserPartnerFilters,
} from "../../utils/listings/userListingFilters";
import {
    Search,
    X,
    ArrowDownUp,
    SlidersHorizontal,
    Check,
    ChevronDown,
    RotateCcw,
} from "lucide-react";

const getDefaultValue = (filter) =>
    filter.defaultValue ?? "all";

const isActive = (filter) =>
    Boolean(
        filter &&
        filter.value !== getDefaultValue(filter)
    );

const FilterSelect = ({ filter }) => {
    return (
        <div className="relative min-w-0">

            <select
                aria-label={filter.label}
                value={filter.value}
                onChange={(event) =>
                    filter.onChange(event.target.value)
                }
                className={`h-9 w-full cursor-pointer appearance-none rounded-lg border pl-3 pr-8 text-xs font-medium outline-none transition focus:ring-2 focus:ring-accent/20 dark:[color-scheme:dark] ${isActive(filter)
                    ? "border-accent-border bg-accent-soft text-accent"
                    : "border-border bg-input text-secondary hover:border-border-strong"
                    }`}
            >
                {filter.options.map((option) => (
                    <option
                        key={option.id ?? option.value}
                        value={option.value}
                    >
                        {option.label}
                    </option>
                ))}
            </select>

            <ChevronDown
                size={14}
                className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 ${isActive(filter)
                    ? "text-accent"
                    : "text-tertiary"
                    }`}
            />

        </div>
    );
};

const UserFilterBar = ({
    search,
    onSearchChange,
    searchPlaceholder = "Пошук...",

    primaryFilter = null,
    filters: baseFilters = [],
    sort = null,

    partnerType = "",
    listings = [],
    productCategories = [],
    partnerFilterValues = {},
    onPartnerFilterChange,

    onReset,
}) => {

    const partnerFilters =
        typeof onPartnerFilterChange === "function"
            ? getUserPartnerFilters({
                partnerType,
                listings,
                productCategories,
                values: partnerFilterValues,
                onChange: onPartnerFilterChange,
            })
            : [];

    const filters = [
        ...baseFilters,
        ...partnerFilters,
    ];

    const [openPanel, setOpenPanel] = useState(null);
    const [draftFilters, setDraftFilters] = useState({});

    const useApplyButton = filters.length > 1;

    const hasDraftChanges = filters.some(
        (filter) =>
            (draftFilters[filter.id] ?? filter.value) !==
            filter.value
    );
    const containerRef = useRef(null);
    const sortButtonRef = useRef(null);
    const filtersButtonRef = useRef(null);

    const panelId = useId();

    const activeFilters = [
        primaryFilter,
        ...filters,
        sort,
    ].filter(isActive);

    const additionalFiltersCount =
        filters.filter(isActive).length;

    const hasActiveFilters =
        activeFilters.length > 0 ||
        Boolean(search.trim());

    const closePanel = (restoreFocus = false) => {
        if (restoreFocus) {
            const trigger =
                openPanel === "sort"
                    ? sortButtonRef.current
                    : filtersButtonRef.current;

            trigger?.focus();
        }
        setDraftFilters({});
        setOpenPanel(null);
    };

    // Закриття при натисканні за межами панелі

    useEffect(() => {
        if (!openPanel) return;

        const handlePointerDown = (event) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target)
            ) {
                setDraftFilters({});
                setOpenPanel(null);
            }
        };

        const handleKeyDown = (event) => {
            if (event.key !== "Escape") return;

            const trigger =
                openPanel === "sort"
                    ? sortButtonRef.current
                    : filtersButtonRef.current;

            trigger?.focus();
            setOpenPanel(null);
        };

        document.addEventListener(
            "pointerdown",
            handlePointerDown
        );

        document.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                handlePointerDown
            );

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };

    }, [openPanel]);

    const togglePanel = (panel) => {

        // Скидаємо незастосовані зміни
        // при відкритті або перемиканні меню

        setDraftFilters({});

        setOpenPanel((previous) =>
            previous === panel ? null : panel
        );
    };
    const applyFilters = () => {

        filters.forEach((filter) => {

            const nextValue =
                draftFilters[filter.id] ?? filter.value;

            if (nextValue !== filter.value) {

                filter.onChange(nextValue);
            }
        });

        setDraftFilters({});

        closePanel(true);
    };

    const iconButtonClass = (active) =>
        `relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border outline-none transition focus-visible:ring-2 focus-visible:ring-accent/30 
${active
            ? "border-accent-border bg-accent-soft text-accent"
            : "border-border bg-surface text-tertiary hover:border-accent-border hover:bg-accent-soft hover:text-accent"
        }
        `;

    return (
        <div
            ref={containerRef}
            className="min-w-0"
        >

            {/* ОСНОВНИЙ РЯДОК */}

            <div className="relative">

                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">

                    {/* Пошук */}

                    <div className="relative w-full min-w-0 sm:w-auto sm:min-w-[120px] sm:flex-1">

                        <Search
                            size={16}
                            className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${search
                                ? "text-accent"
                                : "text-tertiary"
                                }`}
                        />

                        <input
                            type="text"
                            aria-label={searchPlaceholder}
                            value={search}
                            onFocus={() => setOpenPanel(null)}
                            onChange={(event) =>
                                onSearchChange(event.target.value)
                            }
                            placeholder={searchPlaceholder}
                            className={`h-9 w-full rounded-lg border bg-input pl-9 pr-9 text-sm text-primary outline-none transition placeholder:text-placeholder focus:border-accent focus:ring-2 focus:ring-accent/20 ${search
                                ? "border-accent-border"
                                : "border-border"
                                }`}
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => onSearchChange("")}
                                title="Очистити пошук"
                                aria-label="Очистити пошук"
                                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-tertiary transition hover:bg-hover hover:text-secondary"
                            >
                                <X size={14} />
                            </button>
                        )}

                    </div>


                    {/* Основний фільтр */}

                    {primaryFilter && (
                        <div className="min-w-0 flex-1 sm:w-[165px] sm:flex-none">

                            <FilterSelect
                                filter={{
                                    ...primaryFilter,
                                    onChange: (value) => {
                                        primaryFilter.onChange(value);
                                        setOpenPanel(null);
                                    },
                                }}
                            />

                        </div>
                    )}


                    {/* Сортування */}

                    {sort && (
                        <button
                            ref={sortButtonRef}
                            type="button"
                            title="Сортування"
                            aria-label="Сортування"
                            aria-expanded={openPanel === "sort"}
                            aria-controls={
                                openPanel === "sort"
                                    ? panelId
                                    : undefined
                            }
                            onClick={() => togglePanel("sort")}
                            className={iconButtonClass(
                                openPanel === "sort" ||
                                isActive(sort)
                            )}
                        >
                            <ArrowDownUp
                                size={17}
                                strokeWidth={1.8}
                            />
                        </button>
                    )}


                    {/* Додаткові фільтри */}

                    {filters.length > 0 && (
                        <button
                            ref={filtersButtonRef}
                            type="button"
                            title="Додаткові фільтри"
                            aria-label={
                                `Додаткові фільтри: ${additionalFiltersCount} активних`
                            }
                            aria-expanded={openPanel === "filters"}
                            aria-controls={
                                openPanel === "filters"
                                    ? panelId
                                    : undefined
                            }
                            onClick={() => togglePanel("filters")}
                            className={iconButtonClass(
                                openPanel === "filters" ||
                                additionalFiltersCount > 0
                            )}
                        >
                            <SlidersHorizontal
                                size={17}
                                strokeWidth={1.8}
                            />

                            {additionalFiltersCount > 0 && (
                                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full border border-surface bg-brand px-0.5 text-[9px] text-on-brand">
                                    {additionalFiltersCount}
                                </span>
                            )}

                        </button>
                    )}

                </div>


                {/* МЕНЮ СОРТУВАННЯ */}

                {openPanel === "sort" && sort && (
                    <div
                        id={panelId}
                        role="group"
                        aria-label={sort.label}
                        className="absolute right-0 top-full z-30 mt-2 w-full max-w-[250px] rounded-xl border border-border bg-elevated p-1.5 shadow-elevated"
                    >

                        <p className="px-2.5 py-2 text-xs text-tertiary">
                            {sort.label}
                        </p>

                        {sort.options.map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                aria-pressed={
                                    sort.value === option.value
                                }
                                onClick={() => {
                                    sort.onChange(option.value);
                                    closePanel(true);
                                }}
                                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2.5 text-left text-xs transition ${sort.value === option.value
                                    ? "bg-accent-soft font-medium text-accent"
                                    : "text-secondary hover:bg-muted"
                                    }`}
                            >
                                {option.label}

                                {sort.value === option.value && (
                                    <Check
                                        size={15}
                                        className="shrink-0"
                                    />
                                )}

                            </button>
                        ))}

                    </div>
                )}


                {/* МЕНЮ ДОДАТКОВИХ ФІЛЬТРІВ */}

                {openPanel === "filters" && (
                    <div
                        id={panelId}
                        role="group"
                        aria-label="Додаткові фільтри"
                        className="absolute right-0 top-full z-30 mt-2 max-h-[min(60vh,420px)] w-full max-w-[320px] overflow-y-auto overscroll-contain rounded-xl border border-border bg-elevated p-3 shadow-elevated"
                    >

                        <div className="mb-3 flex items-center justify-between gap-2">

                            <p className="text-sm font-medium text-secondary">
                                Додаткові фільтри
                            </p>

                            <button
                                type="button"
                                onClick={() => closePanel(true)}
                                aria-label="Закрити фільтри"
                                className="flex h-6 w-6 items-center justify-center rounded-md text-tertiary transition hover:bg-hover hover:text-secondary"
                            >
                                <X size={15} />
                            </button>

                        </div>

                        <div className="space-y-3">

                            <div className="space-y-3">

                                {filters.map((filter) => {

                                    const currentValue = useApplyButton
                                        ? draftFilters[filter.id] ?? filter.value
                                        : filter.value;

                                    const currentFilter = {

                                        ...filter,

                                        value: currentValue,
                                    };

                                    return (

                                        <div key={filter.id}>

                                            <p className={`mb-1.5 text-xs ${isActive(currentFilter)
                                                ? "text-accent"
                                                : "text-tertiary"
                                                }`}>

                                                {filter.label}

                                            </p>

                                            <FilterSelect
                                                filter={{

                                                    ...currentFilter,

                                                    onChange: (value) => {

                                                        // Якщо фільтр лише один —
                                                        // застосовуємо одразу

                                                        if (!useApplyButton) {

                                                            filter.onChange(value);

                                                            closePanel(true);

                                                            return;
                                                        }

                                                        // Якщо фільтрів декілька —
                                                        // зберігаємо тимчасово

                                                        setDraftFilters(
                                                            (previous) => ({

                                                                ...previous,

                                                                [filter.id]: value,

                                                            })
                                                        );
                                                    },
                                                }}
                                            />

                                        </div>

                                    );
                                })}

                            </div>
                            {useApplyButton && (

                                <div className="mt-4 border-t border-border pt-3">

                                    <button

                                        type="button"

                                        onClick={applyFilters}

                                        disabled={!hasDraftChanges}

                                        className="
                flex h-9 w-full items-center
                justify-center gap-2
                rounded-lg bg-brand
                text-xs font-medium text-on-brand
                transition
                hover:bg-brand-hover
                active:scale-[0.98]
                disabled:cursor-not-allowed
                disabled:bg-muted
                disabled:text-tertiary
                disabled:active:scale-100
            "

                                    >

                                        <Check
                                            size={15}
                                            strokeWidth={2}
                                        />

                                        Застосувати

                                    </button>

                                </div>

                            )}
                        </div>

                    </div>
                )}

            </div>


            {/* АКТИВНІ ФІЛЬТРИ */}

            {hasActiveFilters && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">

                    {activeFilters.map((filter) => {

                        const selectedOption =
                            filter.options.find(
                                (option) =>
                                    option.value === filter.value
                            );

                        return (
                            <button
                                key={filter.id}
                                type="button"
                                onClick={() =>
                                    filter.onChange(
                                        getDefaultValue(filter)
                                    )
                                }
                                title={`Скинути: ${filter.label}`}
                                className="group inline-flex max-w-full items-center gap-1.5 rounded-lg border border-accent-border bg-accent-soft px-2.5 py-1.5 text-[11px] text-accent transition hover:border-accent hover:bg-accent/20 dark:border-accent/30 dark:bg-accent/10"
                            >

                                <span className="truncate">
                                    {filter.label}:{" "}
                                    {selectedOption?.label ||
                                        filter.value}
                                </span>

                                <X
                                    size={12}
                                    className="shrink-0 opacity-60 transition group-hover:opacity-100"
                                />

                            </button>
                        );
                    })}

                    {onReset && (
                        <button
                            type="button"
                            onClick={() => {
                                onReset();
                                setDraftFilters({});
                                setOpenPanel(null);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] text-tertiary transition hover:bg-hover hover:text-secondary"
                        >
                            <RotateCcw size={12} />

                            Скинути все

                        </button>
                    )}

                </div>
            )}

        </div>
    );
};

export default UserFilterBar;