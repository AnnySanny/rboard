
import { useState } from "react";

import {
  LockKeyhole,
  Eye,
  EyeOff,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";

import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";

import Swal from "sweetalert2";

import { auth } from "../../../firebase";

const showToast = (icon, title) => {
  return Swal.fire({
    toast: true,
    position: "top-end",
    icon,
    title,
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    background: "rgb(var(--color-elevated))",
    color: "rgb(var(--color-primary))",
  });
};

export default function ProfilePasswordSettings({
  disabled = false,
}) {
  const [currentPassword, setCurrentPassword] =
    useState("");

  const [newPassword, setNewPassword] =
    useState("");

  const [showCurrentPassword, setShowCurrentPassword] =
    useState(false);

  const [showNewPassword, setShowNewPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);

  const [errors, setErrors] = useState({});

  const busy = disabled || loading;

  const validate = () => {
    const nextErrors = {};

    if (!currentPassword) {
      nextErrors.currentPassword =
        "Введіть поточний пароль.";
    }

    if (newPassword.length < 8) {
      nextErrors.newPassword =
        "Новий пароль має містити щонайменше 8 символів.";
    } else if (newPassword === currentPassword) {
      nextErrors.newPassword =
        "Новий пароль має відрізнятися від поточного.";
    }

    return nextErrors;
  };

  const handleChangePassword = async () => {
    if (busy) return;

    const validationErrors = validate();

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      showToast(
        "warning",
        "Перевірте заповнені поля"
      );
      return;
    }

    const user = auth.currentUser;

    if (!user || !user.email) {
      showToast(
        "error",
        "Не вдалося визначити ваш акаунт"
      );
      return;
    }

    try {
      setLoading(true);

      // Firebase уже зберігає технічний email:
      // 380XXXXXXXXX@rboard.local
      const credential =
        EmailAuthProvider.credential(
          user.email,
          currentPassword
        );

      // Перевіряємо поточний пароль користувача.
      await reauthenticateWithCredential(
        user,
        credential
      );

      // Після повторної автентифікації
      // встановлюємо новий пароль.
      await updatePassword(
        user,
        newPassword
      );

      // Очищаємо поля після успішної зміни.
      setCurrentPassword("");
      setNewPassword("");
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setErrors({});

      showToast(
        "success",
        "Пароль успішно змінено"
      );
    } catch (error) {
      console.error(
        "Помилка зміни пароля:",
        error
      );

      switch (error.code) {
        case "auth/wrong-password":
        case "auth/invalid-credential":
        case "auth/user-mismatch":
          setErrors({
            currentPassword:
              "Поточний пароль неправильний.",
          });

          showToast(
            "error",
            "Не вдалося підтвердити поточний пароль"
          );
          break;

        case "auth/weak-password":
        case "auth/password-does-not-meet-requirements":
          setErrors({
            newPassword:
              "Новий пароль не відповідає вимогам безпеки.",
          });

          showToast(
            "error",
            "Новий пароль занадто слабкий"
          );
          break;

        case "auth/too-many-requests":
          showToast(
            "warning",
            "Забагато спроб. Спробуйте пізніше"
          );
          break;

        case "auth/requires-recent-login":
          showToast(
            "error",
            "Не вдалося підтвердити авторизацію. Спробуйте ще раз"
          );
          break;

        default:
          showToast(
            "error",
            "Не вдалося змінити пароль"
          );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-accent-border bg-accent-soft p-4 sm:p-5 dark:border-border dark:bg-surface">

      {/* Заголовок */}
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-accent dark:bg-accent-soft">
          <LockKeyhole size={19} />
        </span>

        <div className="min-w-0">
          <h4 className="text-sm font-bold text-primary">
            Зміна пароля
          </h4>

          <p className="mt-1 text-xs leading-5 text-secondary">
            Введіть поточний пароль і новий,
            щоб оновити дані для входу в RBoard.
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-4">

        {/* Поточний пароль */}
        <div>
          <label
            htmlFor="profile-current-password"
            className="mb-2 block text-sm font-semibold text-secondary"
          >
            Поточний пароль
          </label>

          <div className="relative">
            <input
              id="profile-current-password"
              type={
                showCurrentPassword
                  ? "text"
                  : "password"
              }
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value);

                if (errors.currentPassword) {
                  setErrors((previous) => ({
                    ...previous,
                    currentPassword: "",
                  }));
                }
              }}
              disabled={busy}
              autoComplete="current-password"
              placeholder="Введіть поточний пароль"
              aria-invalid={Boolean(errors.currentPassword)}
              className={`w-full rounded-xl border bg-input py-3.5 pl-4 pr-12 text-sm text-primary outline-none transition placeholder:text-placeholder disabled:opacity-60 ${errors.currentPassword
                ? "border-danger/60 focus:border-danger focus:ring-4 focus:ring-danger/15"
                : "border-border focus:border-accent focus:ring-4 focus:ring-accent/20"
                }`}
            />

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                setShowCurrentPassword((value) => !value)
              }
              aria-label={
                showCurrentPassword
                  ? "Приховати поточний пароль"
                  : "Показати поточний пароль"
              }
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-tertiary transition hover:bg-accent-soft hover:text-accent"
            >
              {showCurrentPassword ? (
                <EyeOff size={19} />
              ) : (
                <Eye size={19} />
              )}
            </button>
          </div>

          {errors.currentPassword && (
            <p className="mt-2 text-xs leading-5 text-danger">
              {errors.currentPassword}
            </p>
          )}
        </div>

        {/* Новий пароль */}
        <div>
          <label
            htmlFor="profile-new-password"
            className="mb-2 block text-sm font-semibold text-secondary"
          >
            Новий пароль
          </label>

          <div className="relative">
            <input
              id="profile-new-password"
              type={
                showNewPassword
                  ? "text"
                  : "password"
              }
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);

                if (errors.newPassword) {
                  setErrors((previous) => ({
                    ...previous,
                    newPassword: "",
                  }));
                }
              }}
              disabled={busy}
              autoComplete="new-password"
              placeholder="Введіть новий пароль"
              aria-invalid={Boolean(errors.newPassword)}
              className={`w-full rounded-xl border bg-input py-3.5 pl-4 pr-12 text-sm text-primary outline-none transition placeholder:text-placeholder disabled:opacity-60 ${errors.newPassword
                ? "border-danger/60 focus:border-danger focus:ring-4 focus:ring-danger/15"
                : "border-border focus:border-accent focus:ring-4 focus:ring-accent/20"
                }`}
            />

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                setShowNewPassword((value) => !value)
              }
              aria-label={
                showNewPassword
                  ? "Приховати новий пароль"
                  : "Показати новий пароль"
              }
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-tertiary transition hover:bg-accent-soft hover:text-accent"
            >
              {showNewPassword ? (
                <EyeOff size={19} />
              ) : (
                <Eye size={19} />
              )}
            </button>
          </div>

          {errors.newPassword && (
            <p className="mt-2 text-xs leading-5 text-danger">
              {errors.newPassword}
            </p>
          )}
        </div>

        {/* Інформація */}
        <div className="flex items-start gap-2 rounded-xl border border-border bg-surface/70 px-3 py-3 dark:bg-muted">
          <CheckCircle2
            size={17}
            className="mt-0.5 shrink-0 text-accent"
          />

          <p className="text-xs leading-5 text-tertiary">
            Новий пароль повинен містити
            щонайменше 8 символів.
            Після зміни використовуйте його
            для наступного входу.
          </p>
        </div>

        {/* Кнопка збереження */}
        <button
          type="button"
          onClick={handleChangePassword}
          disabled={
            busy ||
            !currentPassword ||
            !newPassword
          }
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-on-brand transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {loading ? (
            <>
              <LoaderCircle
                size={17}
                className="animate-spin"
              />
              Зміна пароля...
            </>
          ) : (
            <>
              <LockKeyhole size={17} />
              Змінити пароль
            </>
          )}
        </button>
      </div>
    </div>
  );
}
