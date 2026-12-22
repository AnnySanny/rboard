import { Check, X } from "lucide-react";

import {
    TESTIMONIAL_LIMITS,
} from "../../../../utils/portfolio/portfolioTestimonialsConfig";
import PortfolioTestimonialAvatarPicker from "./PortfolioTestimonialAvatarPicker";
const inputClass = `
    w-full min-w-0 rounded-xl border border-border
    bg-input px-3 py-2.5 text-base text-primary
    outline-none transition placeholder:text-placeholder
    focus:border-accent focus:ring-2 focus:ring-accent/15
    sm:text-sm
`;

export default function PortfolioTestimonialForm({
    value,
    projects = [],
    projectsLoading = false,
    onChange,
    onSave,
    onCancel,
    saving = false,
}) {

    const projectExists = projects.some(
        (project) => project.id === value.projectId
    );

    const handleProjectChange = (event) => {

        const project = projects.find(
            (item) => item.id === event.target.value
        );

        onChange("projectId", project?.id || "");
        onChange("projectName", project?.name || "");

    };

    return (

        <form
            onSubmit={(event) => {
                event.preventDefault();
                onSave();
            }}
            className="space-y-3 rounded-2xl border border-accent-border bg-muted p-4"
        >
            <PortfolioTestimonialAvatarPicker
                value={value}
                onChange={onChange}
                saving={saving}
            />
            {/* Ім'я клієнта */}

            <input
                type="text"
                value={value.name}
                maxLength={TESTIMONIAL_LIMITS.name}
                onChange={(event) =>
                    onChange("name", event.target.value)
                }
                placeholder="Ім'я клієнта"
                aria-label="Ім'я клієнта"
                className={inputClass}
                required
                disabled={saving}
            />


            {/* Вибір проєкту */}

            <div className="space-y-1.5">

                <label
                    htmlFor="testimonial-project"
                    className="text-xs font-semibold text-secondary"
                >
                    Проєкт
                </label>

                <select
                    id="testimonial-project"
                    value={value.projectId}
                    onChange={handleProjectChange}
                    disabled={saving || projectsLoading}
                    required
                    className={inputClass}
                >

                    <option value="">

                        {projectsLoading
                            ? "Завантаження проєктів..."
                            : "Оберіть проєкт"}

                    </option>

                    {value.projectId && !projectExists && (

                        <option value={value.projectId}>

                            {value.projectName} (недоступний)

                        </option>

                    )}

                    {projects.map((project) => (

                        <option
                            key={project.id}
                            value={project.id}
                        >

                            {project.name}

                        </option>

                    ))}

                </select>

                {!projectsLoading &&
                    !projects.length &&
                    !value.projectId && (

                        <p className="text-xs text-warning">

                            Спочатку додайте хоча б один проєкт.

                        </p>

                    )}

            </div>


            {/* Текст відгуку */}

            <textarea
                value={value.text}
                rows={4}
                maxLength={TESTIMONIAL_LIMITS.text}
                onChange={(event) =>
                    onChange("text", event.target.value)
                }
                placeholder="Текст відгуку"
                aria-label="Текст відгуку"
                className={`${inputClass} resize-y`}
                required
                disabled={saving}
            />

            <div className="text-right text-xs text-tertiary">

                {value.text.length}/{TESTIMONIAL_LIMITS.text}

            </div>


            {/* Соціальні мережі */}

            <input
                type="text"
                inputMode="url"
                value={value.socialUrl}
                maxLength={TESTIMONIAL_LIMITS.socialUrl}
                onChange={(event) =>
                    onChange("socialUrl", event.target.value)
                }
                placeholder="Посилання на профіль (необов'язково)"
                aria-label="Посилання на профіль клієнта"
                className={inputClass}
                disabled={saving}
            />


            {/* Кнопки */}

            <div className="flex flex-wrap justify-end gap-2">

                <button
                    type="button"
                    onClick={onCancel}
                    disabled={saving}
                    className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-secondary transition hover:bg-hover"
                >

                    <X size={16} />

                    Скасувати

                </button>

                <button
                    type="submit"
                    disabled={
                        saving ||
                        projectsLoading ||
                        !value.projectId
                    }
                    className="flex items-center gap-2 rounded-xl bg-brand px-3 py-2 text-sm font-semibold text-on-brand transition hover:bg-brand-hover disabled:opacity-50"
                >

                    <Check size={16} />

                    {saving
                        ? "Збереження..."
                        : "Зберегти"}

                </button>

            </div>

        </form>

    );
}