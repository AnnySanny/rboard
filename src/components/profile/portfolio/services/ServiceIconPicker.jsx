import { useState, useCallback } from "react";

import {
    ImagePlus,
    ImageOff,
    Search,
    Check,
} from "lucide-react";

import Modal from "../../../ui/Modal";

import {
    SERVICE_ICON_GROUPS,
    getServiceIcon,
} from "../../../../utils/portfolio/portfolioServiceIcons";

export default function ServiceIconPicker({
    value = "",
    onChange,
    className = "",
    disabled = false,
}) {

    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState("");

    const SelectedIcon =
        getServiceIcon(value) || ImagePlus;

    const query = search.trim().toLowerCase();

    const filteredGroups = SERVICE_ICON_GROUPS
        .map((group) => ({
            ...group,
            icons: group.icons.filter(
                (item) =>
                    item.label.toLowerCase().includes(query) ||
                    item.value.toLowerCase().includes(query) ||
                    group.label.toLowerCase().includes(query)
            ),
        }))
        .filter((group) => group.icons.length > 0);

    const handleClose = useCallback(() => {

        setIsOpen(false);
        setSearch("");

    }, []);

    const selectIcon = (icon) => {

        onChange(icon);
        handleClose();

    };

    return (
        <>

            <button
                type="button"
                disabled={disabled}
                onClick={() => setIsOpen(true)}
                aria-label="Обрати іконку"
                title="Змінити іконку"
                className={`${className} cursor-pointer transition hover:ring-2 hover:ring-accent/40 disabled:opacity-50 ${
                    !value ? "border border-dashed border-accent" : ""
                }`}
            >

                <SelectedIcon
                    size={25}
                    strokeWidth={1.7}
                />

            </button>

            <Modal
                isOpen={isOpen}
                onClose={handleClose}
                panelClassName="max-w-lg"
            >

                <h3 className="mb-5 pr-10 text-lg font-bold text-primary">

                    Обрати іконку

                </h3>

                {/* Пошук */}

                <div className="relative">

                    <Search
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-tertiary"
                    />

                    <input
                        type="search"
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                        placeholder="Пошук іконки..."
                        aria-label="Пошук іконки"
                        className="h-11 w-full rounded-xl border border-border bg-input pl-10 pr-3 text-sm text-primary outline-none placeholder:text-placeholder focus:border-accent"
                    />

                </div>

                {/* Без іконки */}

                <button
                    type="button"
                    aria-pressed={!value}
                    onClick={() => selectIcon("")}
                    className="mt-3 flex w-full items-center gap-2 rounded-xl border border-border bg-muted p-3 text-sm text-secondary transition hover:border-accent"
                >

                    <ImageOff size={17} />

                    Без іконки

                    {!value && (
                        <Check
                            size={16}
                            className="ml-auto text-accent"
                        />
                    )}

                </button>

                {/* Каталог */}

                <div className="mt-5 space-y-5">

                    {filteredGroups.map((group) => (

                        <div key={group.label}>

                            <h4 className="mb-2 text-xs font-semibold text-tertiary">

                                {group.label}

                            </h4>

                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">

                                {group.icons.map((item) => {

                                    const Icon = item.Icon;

                                    return (

                                        <button
                                            key={item.value}
                                            type="button"
                                            aria-pressed={value === item.value}
                                            onClick={() =>
                                                selectIcon(item.value)
                                            }
                                            className={`flex min-w-0 flex-col items-center justify-center gap-2 rounded-xl border p-2.5 transition ${
                                                value === item.value
                                                    ? "border-accent bg-accent-soft text-accent"
                                                    : "border-border bg-muted text-secondary hover:border-accent hover:text-accent"
                                            }`}
                                        >

                                            <Icon
                                                size={24}
                                                strokeWidth={1.7}
                                            />

                                            <span className="break-words text-[10px]">
                                                {item.label}
                                            </span>

                                        </button>
                                    );
                                })}

                            </div>

                        </div>

                    ))}

                    {!filteredGroups.length && (

                        <p className="py-5 text-center text-sm text-tertiary">
                            Іконок не знайдено.
                        </p>

                    )}

                </div>

            </Modal>

        </>
    );
}