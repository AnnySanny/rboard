import { useMemo, useState } from "react";

import {
    FolderCode,
    Pencil,
    Check,
    Plus,
    Search,
    X,
} from "lucide-react";

import Swal from "sweetalert2";

import PortfolioProjectCard from "./projects/PortfolioProjectCard";

import PortfolioProjectForm from "./projects/PortfolioProjectForm";

import usePortfolioProjects from "../../../hooks/usePortfolioProjects";

import {
    createPortfolioProject,
} from "../../../utils/portfolio/portfolioProjectsConfig";

import {
    showPortfolioServicesToast as showToast,
} from "../../../utils/portfolio/portfolioServicesStorage";


export default function PortfolioProjects({
    profileUid,
    isOwner = false,
    onDiscussProject,
}) {

    const {
        projects,
        loading,
        saving,
        loadError,
        saveProject,
        removeProject,
        reload,
    } = usePortfolioProjects(profileUid, isOwner);


    const [isEditing, setIsEditing] = useState(false);

    const [form, setForm] = useState(null);

    const [search, setSearch] = useState("");


    // Пошук за назвою, описом та посиланням

    const filteredProjects = useMemo(() => {

        const value = search.trim().toLowerCase();

        if (!value) return projects;

        return projects.filter((project) => {

            if (form?.id === project.id) return true;

            return [
                project.name,
                project.description,
                project.url,
            ].some((field) =>
                String(field || "")
                    .toLowerCase()
                    .includes(value)
            );

        });

    }, [projects, search, form?.id]);


    // Додавання

    const handleAdd = () => {

        if (form || saving) return;

        setForm(createPortfolioProject());

    };


    // Редагування

    const handleEdit = (project) => {

        if (form || saving) {

            showToast(
                "info",
                "Спочатку завершіть поточне редагування"
            );

            return;

        }

        setForm({
            ...createPortfolioProject(),
            ...project,
            imageFile: null,
        });

    };


    const handleChange = (key, value) => {

        setForm((previous) =>
            previous
                ? {
                    ...previous,
                    [key]: value,
                }
                : previous
        );

    };


    const handleSave = async () => {

        if (!form || saving) return;

        const success = await saveProject(form);

        if (success) {

            setForm(null);
            setSearch("");

        }

    };


    // Видалення

    const handleRemove = async (project) => {

        if (saving || form) return;

        const result = await Swal.fire({

            title: "Видалити проєкт?",

            text: project.name,

            icon: "warning",

            showCancelButton: true,

            confirmButtonText: "Видалити",

            cancelButtonText: "Скасувати",

            confirmButtonColor: "rgb(var(--color-danger))",

            background: "rgb(var(--color-elevated))",

            color: "rgb(var(--color-primary))",

        });

        if (result.isConfirmed) {

            await removeProject(project.id);

        }

    };


    const renderForm = () => (

        <PortfolioProjectForm
            value={form}
            onChange={handleChange}
            onSave={handleSave}
            onCancel={() => setForm(null)}
            saving={saving}
        />

    );


    return (

        <section className="rounded-3xl border border-border bg-surface p-4 shadow-card sm:p-8">

            <fieldset
                disabled={saving}
                className="min-w-0"
            >

                {/* Заголовок */}

                <div className="flex flex-wrap items-center justify-between gap-3">

                    <h2 className="flex items-center gap-2 text-base font-medium text-primary sm:text-lg">

                        <FolderCode
                            size={20}
                            strokeWidth={1.8}
                            className="shrink-0 text-accent"
                        />

                        Мої проєкти

                    </h2>

                    <div className="flex items-center gap-2">

                        {isOwner && (

                            <span className="rounded-full border border-accent-border bg-accent-soft px-2.5 py-1 text-[10px] font-semibold text-accent sm:text-xs">

                                Партнерський блок

                            </span>

                        )}

                        {isOwner && (

                            <>

                                {isEditing && (

                                    <button
                                        type="button"
                                        disabled={Boolean(form)}
                                        onClick={handleAdd}
                                        aria-label="Додати проєкт"
                                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent transition hover:border-accent disabled:opacity-40"
                                    >

                                        <Plus size={19} />

                                    </button>

                                )}

                                <button
                                    type="button"
                                    disabled={Boolean(form)}
                                    onClick={() =>
                                        setIsEditing(
                                            (previous) => !previous
                                        )
                                    }
                                    aria-label={
                                        isEditing
                                            ? "Завершити редагування"
                                            : "Редагувати проєкти"
                                    }
                                    className={`flex h-9 w-9 items-center justify-center rounded-xl border transition disabled:opacity-40 ${isEditing
                                        ? "border-success-border bg-success-soft text-success"
                                        : "border-accent-border bg-accent-soft text-accent"
                                        }`}
                                >

                                    {isEditing ? (

                                        <Check size={19} />

                                    ) : (

                                        <Pencil size={16} />

                                    )}

                                </button>

                            </>

                        )}

                    </div>

                </div>


                {/* Пошук */}

                {projects.length > 0 && (

                    <div className="relative mt-5">

                        <Search
                            size={17}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-tertiary"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder="Пошук проєктів..."
                            aria-label="Пошук проєктів"
                            className="h-11 w-full rounded-xl border border-border bg-input pl-10 pr-10 text-sm text-primary outline-none transition placeholder:text-placeholder focus:border-accent"
                        />

                        {search && (

                            <button
                                type="button"
                                onClick={() => setSearch("")}
                                aria-label="Очистити пошук"
                                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-tertiary transition hover:bg-hover"
                            >

                                <X size={16} />

                            </button>

                        )}

                    </div>

                )}


                {/* Список проєктів */}

                <div className="mt-5">

                    {loading ? (

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">

                            {[1, 2, 3].map((item) => (

                                <div
                                    key={item}
                                    className="h-52 animate-pulse rounded-2xl bg-muted"
                                />

                            ))}

                        </div>

                    ) : loadError ? (

                        <div className="rounded-2xl border border-border bg-muted p-5 text-center">

                            <p className="text-sm text-secondary">

                                {loadError}

                            </p>

                            <button
                                type="button"
                                onClick={reload}
                                className="mt-3 text-sm font-semibold text-accent hover:underline"
                            >

                                Спробувати ще раз

                            </button>

                        </div>

                    ) : (

                        <>

                            {filteredProjects.length === 0 && !form && (

                                <div className="rounded-2xl border border-dashed border-border-strong bg-muted p-6 text-center text-sm text-tertiary">

                                    {search
                                        ? "Проєктів не знайдено."
                                        : "Проєкти поки не додані."}

                                </div>

                            )}

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">

                                {isEditing && form && !form.id &&
                                    renderForm()
                                }

                                {filteredProjects.map((project) => (

                                    <div
                                        key={project.id}
                                        className="min-w-0"
                                    >

                                        {isEditing && form?.id === project.id ? (

                                            renderForm()

                                        ) : (

                                            <PortfolioProjectCard
                                                project={project}
                                                isEditing={isEditing}
                                                onEdit={handleEdit}
                                                onRemove={handleRemove}
                                                onDiscuss={
                                                    !isOwner && onDiscussProject
                                                        ? () => onDiscussProject({
                                                            title: project.name,
                                                            url: project.url,
                                                        })
                                                        : undefined
                                                }
                                            />

                                        )}

                                    </div>

                                ))}

                            </div>

                        </>

                    )}

                </div>

            </fieldset>

        </section>

    );
}