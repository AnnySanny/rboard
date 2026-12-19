import {
    useState,
    useEffect,
    useRef,
} from "react";

const STORAGE_KEY = "rboard:create-listing-mode";

export default function useFormSteps({
    totalSteps,
    isAuthenticated = false,
}) {

    // Поточний крок
    const [currentStep, setCurrentStep] = useState(1);

    // Найдальший відкритий крок
    const [maxVisitedStep, setMaxVisitedStep] = useState(1);

    // Початок форми для прокручування
    const stepsRef = useRef(null);

    const previousStep = useRef(1);

    // Режим створення оголошення
    const [preferredMode, setPreferredMode] = useState(() => {
        try {
            const savedMode = localStorage.getItem(STORAGE_KEY);

            return savedMode === "full"
                ? "full"
                : "steps";

        } catch {
            return "steps";
        }
    });

    // Гостям доступна тільки покрокова форма
    const mode = isAuthenticated
        ? preferredMode
        : "steps";

    const isStepMode = mode === "steps";
    const isFullMode = mode === "full";

    const isFirstStep = currentStep === 1;
    const isLastStep = currentStep === totalSteps;

    // Перемикання режиму
    const changeMode = (newMode) => {

        if (!isAuthenticated) return;

        if (!["steps", "full"].includes(newMode)) {
            return;
        }

        setPreferredMode(newMode);

        try {
            localStorage.setItem(STORAGE_KEY, newMode);
        } catch {
            // localStorage недоступний
        }
    };

    // Наступний крок
    const nextStep = () => {

        if (currentStep >= totalSteps) return;

        const next = currentStep + 1;

        setCurrentStep(next);

        setMaxVisitedStep((previous) =>
            Math.max(previous, next)
        );
    };

    // Попередній крок
    const prevStep = () => {

        setCurrentStep((previous) =>
            Math.max(1, previous - 1)
        );
    };

    // Перехід до вже відкритого кроку
    const goToStep = (step) => {

        if (
            !Number.isInteger(step) ||
            step < 1 ||
            step > totalSteps ||
            step > maxVisitedStep
        ) {
            return;
        }

        setCurrentStep(step);
    };

    // Показ потрібної частини форми
    const showStep = (step) => {
        return isFullMode || currentStep === step;
    };

    // Скидання кроків після успішного створення
    const resetSteps = () => {
        setCurrentStep(1);
        setMaxVisitedStep(1);
    };

    // Прокручування до початку форми
    useEffect(() => {

        if (previousStep.current === currentStep) {
            return;
        }

        previousStep.current = currentStep;

        if (!isStepMode) return;

        stepsRef.current?.scrollIntoView({
            behavior: window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
                ? "auto"
                : "smooth",

            block: "start",
        });

    }, [currentStep, isStepMode]);

    return {
        mode,
        changeMode,

        currentStep,
        totalSteps,
        maxVisitedStep,

        isStepMode,
        isFullMode,
        isFirstStep,
        isLastStep,

        nextStep,
        prevStep,
        goToStep,
        showStep,
        resetSteps,

        stepsRef,
    };
}