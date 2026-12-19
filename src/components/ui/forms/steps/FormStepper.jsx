import { Check } from "lucide-react";

const FormStepper = ({
    steps = [],
    currentStep,
    maxVisitedStep,
    onStepChange,
    disabled = false,
    summaries = {},
}) => {

    if (!steps.length) return null;
    const compact = steps.length > 3;
    const progress = steps.length > 1
        ? ((currentStep - 1) / (steps.length - 1)) * 100
        : 100;

    return (
        <nav
            aria-label="Кроки створення оголошення"
            className="w-full py-2"
        >

            <div className="relative">

                {/* Лінія прогресу */}

                <div
                    className={`
    absolute h-1 overflow-hidden ${steps.length === 5 ? "hidden sm:block" : ""}
    rounded-full bg-muted sm:top-6
    ${compact ? "top-4" : "top-5"}
`}
                    style={{
                        left: `${50 / steps.length}%`,
                        right: `${50 / steps.length}%`,
                    }}
                >

                    <div
                        className="h-full rounded-full bg-brand
                            transition-all duration-300"
                        style={{
                            width: `${progress}%`,
                        }}
                    />

                </div>

                {/* Кроки */}

                <div
                    className={`relative grid ${steps.length === 5 ? "max-sm:!grid-cols-6 max-sm:gap-y-3" : ""}`}
                    style={{
                        gridTemplateColumns:
                            `repeat(${steps.length}, minmax(0, 1fr))`,
                    }}
                >

                    {steps.map((step, index) => {

                        const number = index + 1;

                        const active = number === currentStep;
                        const completed = number < currentStep;
                        const available = number <= maxVisitedStep;

                        const Icon = step.icon;
                        const summary = summaries[step.id];

                        const showSummary =
                            completed && Boolean(summary?.primary);
                   
                        return (
                            <button
                                key={step.id}
                                type="button"
                                disabled={!available || disabled}
                                aria-current={active ? "step" : undefined}
                                onClick={() => onStepChange(number)}
                                className={`
                                  group relative flex min-w-0 flex-col
items-center gap-1.5 px-1 sm:gap-2

${steps.length === 5
                                        ? "max-sm:col-span-2"
                                        : ""
                                    }

${steps.length === 5 && number === 4
                                        ? "max-sm:!col-start-2"
                                        : ""
                                    }
                                    ${available && !disabled
                                        ? "cursor-pointer"
                                        : "cursor-default"
                                    }
                                `}
                            >
                                {/* Мобільні лінії прогресу для 5 кроків */}

                                {steps.length === 5 && (

                                    <>

                                        {/* З'єднання іконок */}

                                        {[1, 2, 4].includes(number) && (

                                            <span
                                                aria-hidden="true"
                                                className={`
                    pointer-events-none absolute
                    left-[calc(50%+22px)]
                    top-[20px]
                    h-1 w-[calc(100%-44px)]
                    rounded-full transition-colors
                    duration-300 sm:hidden
                    ${completed
                                                        ? "bg-brand"
                                                        : "bg-muted"
                                                    }
                `}
                                            />

                                        )}

                                        {/* Стрілка вправо після третього кроку */}

                                        {number === 3 && (

                                            <span
                                                aria-hidden="true"
                                                className={`
                    pointer-events-none absolute
                    left-[calc(50%+22px)] right-0
                    top-[20px] h-1
                    rounded-full sm:hidden
                    ${completed
                                                        ? "bg-brand"
                                                        : "bg-muted"
                                                    }
                `}
                                            >


                                            </span>

                                        )}

                                        {/* Стрілка зліва до четвертого кроку */}

                                        {number === 4 && (

                                            <span
                                                aria-hidden="true"
                                                className={`
                    pointer-events-none absolute
                    -left-1/2 right-[calc(50%+22px)]
                    top-[20px] h-1
                    rounded-full sm:hidden
                    ${currentStep >= 4
                                                        ? "bg-brand"
                                                        : "bg-muted"
                                                    }
                `}
                                            >

                                            </span>

                                        )}

                                    </>

                                )}
                                {/* Іконка */}

                                <div
                                    className={`
                               relative z-10 flex shrink-0
items-center justify-center
rounded-full border-2
transition-all duration-300
sm:h-[52px] sm:w-[52px]
${steps.length === 5 ? "h-11 w-11" : compact ? "h-9 w-9" : "h-11 w-11"}
                                        ${active
                                            ? "border-brand bg-brand text-on-brand shadow-md shadow-brand/20"
                                            : completed
                                                ? "border-brand bg-brand text-on-brand"
                                                : "border-border bg-surface text-tertiary"
                                        }
                                        ${available && !disabled
                                            ? "group-hover:scale-105"
                                            : ""
                                        }
                                    `}
                                >

                                    {completed ? (
                                        <Check
                                            size={21} className={steps.length === 5 ? "max-sm:h-5 max-sm:w-5 (в обох місцях)" : ""}
                                            strokeWidth={2.5}
                                        />
                                    ) : Icon ? (
                                        <Icon
                                            size={20} className={steps.length === 5 ? "max-sm:h-5 max-sm:w-5 (в обох місцях)" : ""}
                                            strokeWidth={1.9}
                                        />
                                    ) : (
                                        <span className="font-bold">
                                            {number}
                                        </span>
                                    )}

                                </div>

                                {showSummary ? (

                                    // Звичайний горизонтальний підпис

                                    <span
                                        title={
                                            summary.secondary
                                                ? `${summary.primary} • ${summary.secondary}`
                                                : summary.primary
                                        }
                                        className={`flex w-full min-w-0 items-center
    justify-center gap-1 px-0.5
    font-semibold leading-4
    sm:gap-1.5 sm:px-1 sm:text-xs
    ${steps.length === 5 ? "text-xs" : "text-[10px]"}
`}
                                    >

                                        <span className="min-w-0 truncate text-primary">
                                            {summary.primary}
                                        </span>

                                        {summary.secondary && (
                                            <>

                                                <span
                                                    aria-hidden="true"
                                                    className="h-1 w-1 shrink-0
                        rounded-full bg-brand
                        sm:h-[5px] sm:w-[5px]"
                                                />

                                                <span
                                                    className="min-w-0 max-w-[50%]
                        shrink-0 truncate text-secondary"
                                                >
                                                    {summary.secondary}
                                                </span>

                                            </>
                                        )}

                                    </span>

                                ) : (

                                    // Назва активного або наступного кроку

                                    <span
                                        className={`
            w-full min-w-0 truncate text-center
            font-semibold leading-4
            transition-colors sm:text-sm
            ${steps.length === 5 ? "text-xs" : compact ? "text-[10px]" : "text-[11px]"}
            ${active
                                                ? "text-accent"
                                                : completed
                                                    ? "text-primary"
                                                    : "text-tertiary"
                                            }
        `}
                                    >
                                        {step.title}
                                    </span>

                                )}

                            </button>
                        );
                    })}

                </div>

            </div>

        </nav>
    );
};

export default FormStepper;