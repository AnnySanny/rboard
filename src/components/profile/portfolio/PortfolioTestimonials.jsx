import { useState } from "react";

import {
    MessageSquareQuote,
    Pencil,
    Check,
    Plus,
} from "lucide-react";

import Swal from "sweetalert2";

import PortfolioTestimonialCard from "./testimonials/PortfolioTestimonialCard";

import PortfolioTestimonialForm from "./testimonials/PortfolioTestimonialForm";

import usePortfolioTestimonials from "../../../hooks/usePortfolioTestimonials";

import usePortfolioProjects from "../../../hooks/usePortfolioProjects";

import {
    createPortfolioTestimonial,
} from "../../../utils/portfolio/portfolioTestimonialsConfig";

import {
    showPortfolioServicesToast as showToast,
} from "../../../utils/portfolio/portfolioServicesStorage";


export default function PortfolioTestimonials({
    profileUid,
    isOwner = false,
}) {

    const {
        testimonials,
        loading,
        saving,
        loadError,
        saveTestimonial,
        removeTestimonial,
        reload,
    } = usePortfolioTestimonials(profileUid, isOwner);


    const [isEditing, setIsEditing] = useState(false);

    const [form, setForm] = useState(null);

    const editing = isOwner && isEditing;


    // Проєкти завантажуємо лише під час редагування

    const {
        projects,
        loading: projectsLoading,
        loadError: projectsLoadError,
        reload: reloadProjects,
    } = usePortfolioProjects(
        editing ? profileUid : null,
        isOwner
    );


    // Додавання відгуку

    const handleAdd = () => {

        if (form || saving) return;

        setForm(createPortfolioTestimonial());

    };


    // Редагування

    const handleEdit = (testimonial) => {

        if (form || saving) {

            showToast(
                "info",
                "Спочатку завершіть поточне редагування"
            );

            return;

        }

        setForm({
            ...createPortfolioTestimonial(),
            ...testimonial,
        });

    };


    // Оновлення полів форми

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


    // Збереження

    const handleSave = async () => {

        if (!form || saving || projectsLoading) return;

        const selectedProject = projects.find(
            (project) => project.id === form.projectId
        );

        const success = await saveTestimonial({
            ...form,
            projectName:
                selectedProject?.name || form.projectName,
        });

        if (success) {
            setForm(null);
        }

    };


    // Видалення

    const handleRemove = async (testimonial) => {

        if (saving || form) return;

        const result = await Swal.fire({

            title: "Видалити відгук?",

            text: testimonial.name,

            icon: "warning",

            showCancelButton: true,

            confirmButtonText: "Видалити",

            cancelButtonText: "Скасувати",

            confirmButtonColor: "rgb(var(--color-danger))",

            background: "rgb(var(--color-elevated))",

            color: "rgb(var(--color-primary))",

        });

        if (result.isConfirmed) {

            await removeTestimonial(testimonial.id);

        }

    };


    const renderForm = () => (

        <PortfolioTestimonialForm
            value={form}
            projects={projects}
            projectsLoading={projectsLoading}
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

                        <MessageSquareQuote
                            size={20}
                            strokeWidth={1.8}
                            className="shrink-0 text-accent"
                        />

                        Відгуки клієнтів

                    </h2>

                    <div className="flex items-center gap-2">

                        {isOwner && (

                            <span className="rounded-full border border-accent-border bg-accent-soft px-2.5 py-1 text-[10px] font-semibold text-accent sm:text-xs">

                                Партнерський блок

                            </span>

                        )}

                        {isOwner && (

                            <>

                                {editing && (

                                    <button
                                        type="button"
                                        disabled={Boolean(form)}
                                        onClick={handleAdd}
                                        aria-label="Додати відгук"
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
                                        editing
                                            ? "Завершити редагування"
                                            : "Редагувати відгуки"
                                    }
                                    className={`flex h-9 w-9 items-center justify-center rounded-xl border transition disabled:opacity-40 ${editing
                                            ? "border-success-border bg-success-soft text-success"
                                            : "border-accent-border bg-accent-soft text-accent"
                                        }`}
                                >

                                    {editing ? (

                                        <Check size={19} />

                                    ) : (

                                        <Pencil size={16} />

                                    )}

                                </button>

                            </>

                        )}

                    </div>

                </div>

                {testimonials.length > 0 && (

                    <p className="mt-2 text-xs text-tertiary">

                        Відгуки опубліковані партнером.

                    </p>

                )}


                {/* Помилка завантаження проєктів */}

                {editing && projectsLoadError && (

                    <div className="mt-4 rounded-xl border border-warning-border bg-warning-soft p-3 text-sm text-warning">

                        Не вдалося завантажити проєкти.

                        <button
                            type="button"
                            onClick={reloadProjects}
                            className="ml-2 font-semibold underline"
                        >

                            Повторити

                        </button>

                    </div>

                )}


                {/* Відгуки */}

                <div className="mt-5">

                    {loading ? (

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">

                            {[1, 2, 3].map((item) => (

                                <div
                                    key={item}
                                    className="h-40 animate-pulse rounded-2xl bg-muted"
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

                            {testimonials.length === 0 && !form && (

                                <div className="rounded-2xl border border-dashed border-border-strong bg-muted p-6 text-center text-sm text-tertiary">

                                    Відгуки клієнтів поки не додані.

                                </div>

                            )}

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">

                                {editing && form && !form.id &&
                                    renderForm()
                                }

                                {testimonials.map((testimonial) => (

                                    <div
                                        key={testimonial.id}
                                        className="min-w-0"
                                    >

                                        {editing &&
                                            form?.id === testimonial.id ? (

                                            renderForm()

                                        ) : (

                                            <PortfolioTestimonialCard
                                                testimonial={testimonial}
                                                isEditing={editing}
                                                onEdit={handleEdit}
                                                onRemove={handleRemove}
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