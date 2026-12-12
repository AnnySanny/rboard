
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  X,
} from "lucide-react";

export default function ResetPasswordModal({
  user,
  loading = false,
  error = "",
  onClose,
  onSubmit,
}) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [validationError, setValidationError] =
    useState("");

  useEffect(() => {
    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !loading) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [loading, onClose]);

  const handleSubmit = (event) => {
    event.preventDefault();
    setValidationError("");

    if (password.length < 8) {
      setValidationError(
        "Пароль має містити щонайменше 8 символів."
      );
      return;
    }

    if (
      new TextEncoder().encode(password).length >
      4096
    ) {
      setValidationError("Пароль занадто довгий.");
      return;
    }

    if (password !== confirmPassword) {
      setValidationError("Паролі не збігаються.");
      return;
    }

    onSubmit(password);
  };

  const inputClass = `
    w-full rounded-xl border border-border
    bg-input py-3.5 pl-4 pr-12
    text-sm text-primary
    outline-none transition
    placeholder:text-placeholder
    hover:border-border-strong
    focus:border-accent focus:bg-input
    focus:ring-4 focus:ring-accent/20
    disabled:cursor-not-allowed
    disabled:opacity-60
  `;

  return (
    <div
      className="
        fixed inset-0 z-[10000]
        flex items-center justify-center
        overflow-y-auto managed-listing-scroll
        bg-overlay/60
        p-3 backdrop-blur-[3px] sm:p-6
      "
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !loading
        ) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-password-title"
        className="
          relative my-auto w-full max-w-[470px]
          overflow-hidden rounded-[28px]
          border border-border bg-elevated
          shadow-elevated
        "
      >
        {/* Верхня частина */}
        <div className="relative border-b border-border px-6 pb-5 pt-7 sm:px-8">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Закрити"
            className="
              absolute right-5 top-5
              flex h-9 w-9 items-center
              justify-center rounded-xl
              text-tertiary transition
              hover:bg-hover hover:text-secondary
              disabled:opacity-50
            "
          >
            <X size={19} />
          </button>
          <h2
            id="reset-password-title"
            className="text-2xl font-black tracking-tight text-primary"
          >
            Скидання пароля
          </h2>

          <p className="mt-2 text-sm leading-6 text-tertiary">
            Встановіть новий пароль для обраного
            користувача.
          </p>

          <div
            className="
              mt-5 flex items-center gap-3
              rounded-2xl border border-border
              bg-muted p-3
            "
          >
            <div
              className="
                flex h-11 w-11 shrink-0
                items-center justify-center
                rounded-xl bg-accent-soft
                font-black text-accent
              "
            >
              {user.login?.trim()?.[0]?.toUpperCase() ||
                "U"}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-primary">
                {user.login || "Без імені"}
              </p>

              <p className="mt-0.5 truncate text-xs text-tertiary">
                {user.phone || user.email || "Користувач RBoard"}
              </p>
            </div>
          </div>
        </div>

        {/* Форма */}
        <form onSubmit={handleSubmit}>
          <div className="space-y-5 px-6 py-6 sm:px-8">
            <div>
              <label
                htmlFor="reset-new-password"
                className="mb-2 block text-sm font-bold text-secondary"
              >
                Новий пароль
              </label>

              <div className="relative">
                <input
                  id="reset-new-password"
                  type={
                    showPassword ? "text" : "password"
                  }
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setValidationError("");
                  }}
                  placeholder="Введіть новий пароль"
                  autoComplete="new-password"
                  maxLength={128}
                  disabled={loading}
                  className={inputClass}
                  autoFocus
                  required
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((value) => !value)
                  }
                  disabled={loading}
                  aria-label={
                    showPassword
                      ? "Приховати пароль"
                      : "Показати пароль"
                  }
                  className="
                    absolute right-3 top-1/2
                    flex h-9 w-9 -translate-y-1/2
                    items-center justify-center
                    rounded-lg text-tertiary
                    hover:bg-accent-soft
                    hover:text-accent
                  "
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              <p className="mt-2 text-xs text-tertiary">
                Мінімум 8 символів.
              </p>
            </div>

            <div>
              <label
                htmlFor="reset-confirm-password"
                className="mb-2 block text-sm font-bold text-secondary"
              >
                Підтвердіть пароль
              </label>

              <div className="relative">
                <input
                  id="reset-confirm-password"
                  type={
                    showConfirmPassword
                      ? "text"
                      : "password"
                  }
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    setValidationError("");
                  }}
                  placeholder="Повторіть новий пароль"
                  autoComplete="new-password"
                  maxLength={128}
                  disabled={loading}
                  className={inputClass}
                  required
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(
                      (value) => !value
                    )
                  }
                  disabled={loading}
                  aria-label={
                    showConfirmPassword
                      ? "Приховати пароль"
                      : "Показати пароль"
                  }
                  className="
                    absolute right-3 top-1/2
                    flex h-9 w-9 -translate-y-1/2
                    items-center justify-center
                    rounded-lg text-tertiary
                    hover:bg-accent-soft
                    hover:text-accent
                  "
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {(validationError || error) && (
              <div
                role="alert"
                className="
                  flex items-start gap-2.5
                  rounded-xl border border-danger-border
                  bg-danger-soft px-4 py-3
                  text-sm text-danger
                "
              >
                <AlertTriangle
                  size={18}
                  className="mt-0.5 shrink-0"
                />

                <p>{validationError || error}</p>
              </div>
            )}

            <div
              className="
                flex items-start gap-3
                rounded-2xl border border-accent-border
                bg-accent-soft/60 p-4
              "
            >
              <ShieldCheck
                size={19}
                className="mt-0.5 shrink-0 text-accent"
              />

              <p className="text-xs leading-5 text-secondary">
                Після зміни старий пароль перестане
                працювати. Переконайтеся, що ви
                перевірили власника акаунта перед
                відновленням доступу.
              </p>
            </div>
          </div>

          {/* Кнопки */}
          <div
            className="
              flex flex-col-reverse gap-3
              border-t border-border
              bg-muted/70 px-6 py-5
              sm:flex-row sm:px-8
            "
          >
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="
                flex min-h-12 flex-1
                items-center justify-center
                rounded-xl border border-border
                bg-surface px-4 text-sm
                font-bold text-secondary
                transition hover:bg-hover
                disabled:opacity-50
              "
            >
              Скасувати
            </button>

            <button
              type="submit"
              disabled={loading}
              className="
                flex min-h-12 flex-1
                items-center justify-center
                gap-2 rounded-xl bg-brand
                px-4 text-sm font-bold
                text-on-brand shadow-card
                transition hover:bg-brand-hover
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            >
              {loading ? (
                <>
                  <span
                    className="
                      h-4 w-4 animate-spin
                      rounded-full border-2
                      border-white/40
                      border-t-white
                    "
                  />
                  Збереження...
                </>
              ) : (
                <>
                  <KeyRound size={17} />
                  Змінити пароль
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
