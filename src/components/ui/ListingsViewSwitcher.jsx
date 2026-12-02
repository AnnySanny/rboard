import {
    LayoutGrid,
    List,
} from "lucide-react";

const ListingsViewSwitcher = ({
    value = "cards",
    onChange,
    tableDisabled = false,
}) => {

    return (
        <div
            role="group"
            aria-label="Режим відображення оголошень"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1"
        >

            <button
                type="button"
                onClick={() => onChange("cards")}
                aria-pressed={value === "cards"}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition sm:text-sm ${
                    value === "cards"
                        ? "bg-blue-50 text-[#2861ed]"
                        : "text-slate-500 hover:bg-slate-50"
                }`}
            >

                <LayoutGrid
                    className="h-4 w-4"
                    strokeWidth={1.8}
                />

                Картки

            </button>

            <button
                type="button"
                onClick={() => onChange("table")}
                aria-pressed={value === "table"}
                disabled={tableDisabled}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition sm:text-sm disabled:cursor-not-allowed disabled:opacity-50 ${
                    value === "table"
                        ? "bg-blue-50 text-[#2861ed]"
                        : "text-slate-500 hover:bg-slate-50"
                }`}
            >

                <List
                    className="h-4 w-4"
                    strokeWidth={1.8}
                />

                Таблиця

            </button>

        </div>
    );
};

export default ListingsViewSwitcher;