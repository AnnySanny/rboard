import { useState } from "react";

import {
    BriefcaseBusiness,
    Pencil,
} from "lucide-react";

import PortfolioServicesEditor from "./services/PortfolioServicesEditor";

import {
    createPortfolioServices,
} from "../../../utils/portfolio/portfolioServicesConfig";

import PortfolioServicesDisplay from "./services/PortfolioServicesDisplay";

export default function PortfolioServices({
    isOwner = false,
}) {

    const [data, setData] = useState(
        createPortfolioServices
    );

    const [isEditing, setIsEditing] =
        useState(false);


    const handleSave = (newData) => {

        setData(newData);
        setIsEditing(false);

    };

    return (
        <section className="rounded-3xl border border-border bg-surface p-4 shadow-card sm:p-8">

            {/* Заголовок */}

            <div className="flex flex-wrap items-center justify-between gap-3">

                <h2 className="flex min-w-0 items-center gap-2 text-base font-medium text-primary sm:text-lg">

                    <BriefcaseBusiness
                        size={20}
                        strokeWidth={1.8}
                        className="shrink-0 text-accent"
                    />

                    <span className="break-words">
                        {data.title}
                    </span>

                </h2>

                <div className="flex items-center gap-2">

                    <span className="rounded-full border border-accent-border bg-accent-soft px-2.5 py-1 text-[10px] font-semibold text-accent sm:text-xs">

                        Партнерський блок

                    </span>

                    {isOwner && (

                        <button
                            type="button"
                            onClick={() => setIsEditing(true)}
                            aria-label="Редагувати послуги"
                            title="Редагувати послуги"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent transition hover:border-accent hover:bg-accent/20"
                        >

                            <Pencil size={16} />

                        </button>

                    )}

                </div>

            </div>

            {/* Послуги */}

<div className="mt-5">

    <PortfolioServicesDisplay
        data={data}
    />

</div>

            {/* Редактор */}

            {isOwner && isEditing && (

                <PortfolioServicesEditor
                    initialValue={data}
                    onSave={handleSave}
                    onClose={() => setIsEditing(false)}
                />

            )}

        </section>
    );
}