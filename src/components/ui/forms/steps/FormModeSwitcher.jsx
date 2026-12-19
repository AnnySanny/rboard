import {
    ListOrdered,
    LayoutPanelTop,
} from "lucide-react";

const modes = [
    {
        id: "steps",
        label: "Покроково",
        icon: ListOrdered,
    },
    {
        id: "full",
        label: "Вся форма",
        icon: LayoutPanelTop,
    },
];

const FormModeSwitcher = ({
    mode,
    onChange,
    disabled = false,
}) => {

    return (
        <div
            role="group"
            aria-label="Режим створення оголошення"
            className="inline-flex w-full items-center gap-1
                rounded-2xl border border-border bg-muted
                p-1 sm:w-auto"
        >

            {modes.map((item) => {

                const Icon = item.icon;
                const active = mode === item.id;

                return (
                    <button
                        key={item.id}
                        type="button"
                        disabled={disabled}
                        aria-pressed={active}
                        onClick={() => onChange(item.id)}
                        className={`
                            flex flex-1 items-center justify-center
                            gap-2 whitespace-nowrap rounded-xl
                            px-4 py-2.5 text-sm font-semibold
                            transition-all duration-200
                            disabled:cursor-not-allowed
                            disabled:opacity-60
                            sm:flex-none sm:px-5
                            ${
                                active
                                    ? "bg-brand text-on-brand shadow-sm"
                                    : "text-secondary hover:bg-hover hover:text-primary"
                            }
                        `}
                    >

                        <Icon
                            size={17}
                            strokeWidth={1.9}
                        />

                        {item.label}

                    </button>
                );
            })}

        </div>
    );
};

export default FormModeSwitcher;