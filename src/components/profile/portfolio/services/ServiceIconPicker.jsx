import {
    useState,
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
} from "react";

import { createPortal } from "react-dom";

import {
    ImagePlus,
    ImageOff,
    Search,
    Check,
    X,
} from "lucide-react";
import {
    SERVICE_ICON_COLORS,
    getServiceIconColor,
} from "../../../../utils/portfolio/portfolioServiceColors";
import Modal from "../../../ui/Modal";

import {
    SERVICE_ICON_GROUPS,
    getServiceIcon,
} from "../../../../utils/portfolio/portfolioServiceIcons";

export default function ServiceIconPicker({
    value = "",
    onChange,
    iconColor = "accent",
    onColorChange,
    className = "",
    disabled = false,
}) {

    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState("");
    const triggerRef = useRef(null);
    const panelRef = useRef(null);

    const [position, setPosition] = useState(null);

    const [isDesktop, setIsDesktop] = useState(
        () => window.matchMedia("(min-width: 768px)").matches
    );

    useEffect(() => {

        const media = window.matchMedia(
            "(min-width: 768px)"
        );

        const handleChange = (event) => {
            setIsDesktop(event.matches);
        };

        setIsDesktop(media.matches);

        media.addEventListener("change", handleChange);

        return () => {
            media.removeEventListener("change", handleChange);
        };

    }, []);
    const [activeGroup, setActiveGroup] = useState(
        SERVICE_ICON_GROUPS[0]?.label || ""
    );

    const SelectedIcon =
        getServiceIcon(value) || ImagePlus;
    const selectedColor = getServiceIconColor(iconColor);
    const query = search.trim().toLowerCase();

    const isSearching = Boolean(query);

    const visibleIcons = isSearching
        ? SERVICE_ICON_GROUPS.flatMap((group) =>
            group.icons.filter(
                (item) =>
                    item.label.toLowerCase().includes(query) ||
                    item.value.toLowerCase().includes(query) ||
                    group.label.toLowerCase().includes(query)
            )
        )
        : SERVICE_ICON_GROUPS.find(
            (group) => group.label === activeGroup
        )?.icons || [];

    const handleOpen = () => {
        if (isOpen && isDesktop) {
            handleClose();
            return;
        }

        setPosition(null);
        const selectedGroup = SERVICE_ICON_GROUPS.find(
            (group) =>
                group.icons.some(
                    (item) => item.value === value
                )
        );

        setActiveGroup(
            selectedGroup?.label ||
            SERVICE_ICON_GROUPS[0]?.label ||
            ""
        );

        setSearch("");
        setIsOpen(true);

    };

    const handleClose = useCallback(() => {

        setIsOpen(false);
        setSearch("");

    }, []);
    useLayoutEffect(() => {

        if (!isOpen || !isDesktop) return;

        const updatePosition = () => {

            const trigger = triggerRef.current;
            const panel = panelRef.current;

            if (!trigger || !panel) return;

            const rect = trigger.getBoundingClientRect();

            const width = panel.offsetWidth;
            const height = panel.offsetHeight;

            const gap = 10;
            const padding = 12;

            if (
                rect.bottom <= 0 ||
                rect.top >= window.innerHeight
            ) {
                handleClose();
                return;
            }

            let left;
            let top = rect.top;

            // Спочатку пробуємо відкрити праворуч.

            if (
                rect.right + gap + width <=
                window.innerWidth - padding
            ) {

                left = rect.right + gap;

            } else if (
                rect.left - width - gap >= padding
            ) {

                // Якщо місця немає — ліворуч.

                left = rect.left - width - gap;

            } else {

                // Якщо збоку немає місця — знизу або зверху.

                left = rect.left;

                top =
                    rect.bottom + gap + height <=
                        window.innerHeight - padding
                        ? rect.bottom + gap
                        : rect.top - height - gap;

            }

            left = Math.max(
                padding,
                Math.min(
                    left,
                    window.innerWidth - width - padding
                )
            );

            top = Math.max(
                padding,
                Math.min(
                    top,
                    window.innerHeight - height - padding
                )
            );

            setPosition((previous) =>
                previous?.left === left &&
                    previous?.top === top
                    ? previous
                    : { left, top }
            );

        };

        const handleOutsideClick = (event) => {

            if (
                triggerRef.current?.contains(event.target) ||
                panelRef.current?.contains(event.target)
            ) {
                return;
            }

            handleClose();

        };

        const handleKeyDown = (event) => {

            if (event.key === "Escape") {
                handleClose();
            }

        };

        updatePosition();

        const observer = new ResizeObserver(updatePosition);

        if (panelRef.current) {
            observer.observe(panelRef.current);
        }

        window.addEventListener("resize", updatePosition);
        window.addEventListener("scroll", updatePosition, true);

        document.addEventListener(
            "pointerdown",
            handleOutsideClick
        );

        document.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {

            observer.disconnect();

            window.removeEventListener("resize", updatePosition);
            window.removeEventListener("scroll", updatePosition, true);

            document.removeEventListener(
                "pointerdown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );

        };

    }, [isOpen, isDesktop, handleClose]);
    const selectIcon = (icon) => {

        onChange(icon);
        handleClose();

    };
    const pickerContent = (
        <>
            <h3 className="mb-4 pr-10 text-base font-semibold text-primary">

                Обрати іконку

            </h3>

            {/* Пошук */}

            <div className="relative">

                <Search
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tertiary"
                />

                <input
                    type="search"
                    value={search}
                    onChange={(event) =>
                        setSearch(event.target.value)
                    }
                    placeholder="Пошук іконки..."
                    aria-label="Пошук іконки"
                    className="h-10 w-full rounded-xl border border-border bg-input pl-9 pr-9 text-sm text-primary outline-none placeholder:text-placeholder focus:border-accent [&::-webkit-search-cancel-button]:appearance-none"
                />

                {search && (

                    <button
                        type="button"
                        onClick={() => setSearch("")}
                        aria-label="Очистити пошук"
                        className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-tertiary hover:bg-hover"
                    >

                        <X size={15} />

                    </button>

                )}

            </div>

            {/* Налаштування без активного пошуку */}

            {!isSearching && (

                <>

                    {/* Без іконки */}

                    <button
                        type="button"
                        aria-pressed={!value}
                        onClick={() => selectIcon("")}
                        className={`mt-2 flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${!value
                            ? "border-accent-border bg-accent-soft text-accent"
                            : "border-border bg-muted text-secondary hover:border-accent-border"
                            }`}
                    >

                        <ImageOff size={15} />

                        Без іконки

                        {!value && (

                            <Check
                                size={15}
                                className="ml-auto text-accent"
                            />

                        )}

                    </button>
                    {/* Палітра кольорів */}

                    <div className="mt-3">

                        <div className="mb-2 flex items-center justify-between gap-2">

                            <span className="text-xs font-semibold text-secondary">

                                Колір:

                            </span>

                            <span className="text-[10px] text-tertiary">

                                {selectedColor.label}

                            </span>

                        </div>

                        <div className="grid grid-cols-8 gap-1.5">

                            {SERVICE_ICON_COLORS.map((color) => (

                                <button
                                    key={color.value}
                                    type="button"
                                    disabled={disabled}
                                    title={color.label}
                                    aria-label={color.label}
                                    aria-pressed={
                                        selectedColor.value === color.value
                                    }
                                    onClick={() =>
                                        onColorChange(color.value)
                                    }
                                    className={`mx-auto flex h-6 w-6 items-center justify-center rounded-full border border-black/10 transition hover:scale-110 ${color.swatch} ${selectedColor.value === color.value
                                        ? "ring-2 ring-accent ring-offset-2 ring-offset-surface"
                                        : ""
                                        }`}
                                />

                            ))}

                        </div>

                    </div>
                    {/* Категорії */}

                    <div className="mt-3 flex flex-wrap gap-1.5">

                        {SERVICE_ICON_GROUPS.map((group) => (

                            <button
                                key={group.label}
                                type="button"
                                aria-pressed={
                                    activeGroup === group.label
                                }
                                onClick={() =>
                                    setActiveGroup(group.label)
                                }
                                className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-medium transition ${activeGroup === group.label
                                    ? "border-accent-border bg-accent-soft text-accent"
                                    : "border-border bg-muted text-secondary hover:border-accent-border"
                                    }`}
                            >

                                {group.label}

                            </button>

                        ))}

                    </div>

                </>

            )}

            {/* Іконки */}

            <div className="mt-3 max-h-[40vh] overflow-y-auto pr-0.5 sm:max-h-64">

                <div className="grid grid-cols-4 gap-1.5">

                    {visibleIcons.map((item) => {

                        const Icon = item.Icon;

                        return (

                            <button
                                key={item.value}
                                type="button"
                                title={item.label}
                                aria-pressed={
                                    value === item.value
                                }
                                onClick={() =>
                                    selectIcon(item.value)
                                }
                                className={`flex min-h-[62px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border p-1.5 transition ${value === item.value
                                    ? "border-accent bg-accent-soft text-accent"
                                    : "border-border bg-muted text-secondary hover:border-accent hover:text-accent"
                                    }`}
                            >

                                <Icon
                                    size={21}
                                    strokeWidth={1.7}
                                    className={`shrink-0 ${selectedColor.text}`}
                                />

                                <span className="w-full break-words text-center text-[9px] leading-tight">

                                    {item.label}

                                </span>

                            </button>

                        );
                    })}

                </div>

                {!visibleIcons.length && (

                    <p className="py-6 text-center text-xs text-tertiary">

                        Іконок не знайдено.

                    </p>

                )}

            </div>
        </>
    );

    return (
        <>

            {/* Кнопка вибору іконки */}

            <button
                type="button"
                ref={triggerRef}
                disabled={disabled}
                onClick={handleOpen}
                aria-label="Обрати іконку"
                title="Змінити іконку"
                className={`${className} cursor-pointer transition hover:ring-2 hover:ring-accent/40 disabled:opacity-50 ${!value
                    ? "border border-dashed"
                    : ""
                    }`}
            >

                <SelectedIcon
                    size={25}
                    strokeWidth={1.7}
                />

            </button>

            {/* Каталог іконок */}

            {isDesktop ? (

                isOpen && createPortal(

                    <div
                        ref={panelRef}
                        role="dialog"
                        aria-label="Вибір іконки"
                        style={{
                            top: position?.top ?? 0,
                            left: position?.left ?? 0,
                            visibility: position
                                ? "visible"
                                : "hidden",
                        }}
                        className="fixed z-[110] max-h-[calc(100vh-24px)] w-[340px] max-w-[calc(100vw-24px)] overflow-y-auto rounded-2xl border border-border bg-elevated p-4 shadow-elevated"
                    >

                        <button
                            type="button"
                            onClick={handleClose}
                            aria-label="Закрити каталог"
                            className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-lg text-tertiary transition hover:bg-hover hover:text-primary"
                        >

                            <X size={17} />

                        </button>

                        {pickerContent}

                    </div>,

                    document.body

                )

            ) : (

                <Modal
                    isOpen={isOpen}
                    onClose={handleClose}
                    panelClassName="max-w-sm"
                >

                    {pickerContent}

                </Modal>

            )}

        </>
    );
}