import { useState, useEffect, useRef } from "react";
import {
  collection,
  doc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import Swal from "sweetalert2";
import { useLocation } from "react-router-dom";
import Navbar from "../../components/pageComponent/Navbar";
import Footer from "../../components/pageComponent/Footer";
import { auth, db } from "../../firebase";
import { useContest } from "../../context/ContestContext";
const MAX_FEEDBACK_PER_DAY = 3;
const FEEDBACK_LIMIT_HOURS = 24;

const getVisitorId = () => {
  let visitorId =
    localStorage.getItem(
      "rboardVisitorId"
    );

  if (!visitorId) {
    visitorId =
      crypto.randomUUID();

    localStorage.setItem(
      "rboardVisitorId",
      visitorId
    );
  }

  return visitorId;
};
const SnowmanChallenge = ({ onCollect, disabled }) => {
  const [phase, setPhase] = useState("idle");
  const [progress, setProgress] = useState(0);

  const pointerRef = useRef(null);

  const gameRef = useRef({
    phase: "idle",
    progress: 0,
    budget: 0,
    last: null,
    anchor: null,
    graceUntil: 0,
  });

  const startGame = () => {
    if (disabled) return;

    gameRef.current = {
      phase: "green",
      progress: 0,
      budget: 0,
      last: null,
      anchor: null,
      graceUntil: 0,
    };

    setProgress(0);
    setPhase("green");
  };

  useEffect(() => {
    if (
      phase !== "green" &&
      phase !== "red" &&
      phase !== "failed"
    ) {
      return;
    }

    const duration =
      phase === "green"
        ? 1500 + Math.random() * 1000
        : phase === "red"
          ? 1000 + Math.random() * 1000
          : 1600;

    const timer = setTimeout(() => {
      const game = gameRef.current;

      if (game.phase !== phase) return;

      if (phase === "green") {
        game.phase = "red";
        game.anchor = game.last;
        game.graceUntil = performance.now() + 220;

        setPhase("red");
      } else {
        game.phase = "green";
        game.budget = 0;
        game.last = null;
        game.anchor = null;

        setPhase("green");
      }
    }, duration);

    return () => clearTimeout(timer);
  }, [phase]);

  const failAttempt = () => {
    const game = gameRef.current;

    if (game.phase !== "red") return;

    game.phase = "failed";
    game.progress = 0;
    game.budget = 0;
    game.last = null;
    game.anchor = null;

    setProgress(0);
    setPhase("failed");

    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "error",
      title: "Йой, сніговик тебе помітив!",
      text: "На червоне світло потрібно завмерти!",
      showConfirmButton: false,
      timer: 2200,
      timerProgressBar: true,
    });
  };

  const advance = (amount) => {
    const game = gameRef.current;

    if (game.phase !== "green" || disabled) return;

    const movement = Math.max(
      0,
      Math.min(amount, 0.4 - game.budget)
    );

    game.budget += movement;

    game.progress = Math.min(
      1,
      game.progress + movement
    );

    setProgress(game.progress);

    if (game.progress >= 1) {
      game.phase = "ready";
      setPhase("ready");
    }
  };

  const handlePointerDown = (event) => {
    const game = gameRef.current;

    if (
      disabled ||
      !event.isPrimary ||
      event.pointerType === "mouse" ||
      !["green", "red"].includes(game.phase)
    ) {
      return;
    }

    pointerRef.current = event.pointerId;

    game.last = {
      x: event.clientX,
      y: event.clientY,
    };

    game.anchor = game.last;

    event.currentTarget.setPointerCapture(
      event.pointerId
    );
  };

  const handlePointerMove = (event) => {
    const game = gameRef.current;

    if (
      disabled ||
      !event.isPrimary ||
      !["green", "red"].includes(game.phase)
    ) {
      return;
    }

    if (
      event.pointerType !== "mouse" &&
      pointerRef.current !== event.pointerId
    ) {
      return;
    }

    const point = {
      x: event.clientX,
      y: event.clientY,
    };

    const previous = game.last;
    game.last = point;

    if (game.phase === "red") {
      if (
        performance.now() < game.graceUntil ||
        !game.anchor
      ) {
        game.anchor = point;
        return;
      }

      const distance = Math.hypot(
        point.x - game.anchor.x,
        point.y - game.anchor.y
      );

      if (distance > 8) {
        failAttempt();
      }

      return;
    }

    if (!previous) return;

    const height =
      event.currentTarget.getBoundingClientRect().height;

    const movement = Math.max(
      0,
      (previous.y - point.y) / height
    );

    advance(movement * 1.6);
  };

  const releasePointer = (event) => {
    if (pointerRef.current !== event.pointerId) {
      return;
    }

    pointerRef.current = null;
    gameRef.current.last = null;
    gameRef.current.anchor = null;
  };

  const handleKeyDown = (event) => {
    if (
      disabled ||
      !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]
        .includes(event.key)
    ) {
      return;
    }

    const game = gameRef.current;

    if (!["green", "red"].includes(game.phase)) {
      return;
    }

    event.preventDefault();

    if (game.phase === "red") {
      if (performance.now() >= game.graceUntil) {
        failAttempt();
      }

      return;
    }

    if (event.key === "ArrowUp") {
      advance(0.05);
    }
  };

  const isGreen = phase === "green";
  const isRed = phase === "red";
  const isReady = phase === "ready";

  const status =
    phase === "idle"
      ? "Готовий до випробування?"
      : isGreen
        ? "Рухайся!"
        : isRed
          ? "Завмри!"
          : isReady
            ? "Ти дістався чобітка!"
            : "Починаємо спочатку...";

  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6 sm:pb-20">

      <div className="rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-blue-50 to-indigo-50 p-4 shadow-sm sm:p-8">

        <div className="text-center">
          <h2 className="text-2xl font-black text-slate-950 sm:text-4xl">
            Не розбуди сніговика!
          </h2>

          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            Рухай курсором або пальцем вгору,
            коли сніговик відвернувся.
            Якщо він дивиться на тебе — завмри!
            Дістанься чобітка та забери його.
          </p>
        </div>

        <div className="mt-5 flex flex-col items-center">

          <svg
            viewBox="0 0 120 120"
            className="h-24 w-24 sm:h-32 sm:w-32"
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="85"
              r="30"
              fill="white"
              stroke="#cbd5e1"
              strokeWidth="2"
            />

            <circle
              cx="60"
              cy="38"
              r="25"
              fill="white"
              stroke="#cbd5e1"
              strokeWidth="2"
            />

            <rect
              x="42"
              y="2"
              width="36"
              height="18"
              rx="4"
              fill="#1e293b"
            />

            <rect
              x="30"
              y="16"
              width="60"
              height="8"
              rx="3"
              fill="#334155"
            />

            {isGreen ? (
              <>
                <circle
                  cx="73"
                  cy="34"
                  r="3"
                  fill="#334155"
                />

                <path
                  d="M80 38 L99 43 L80 47 Z"
                  fill="#f97316"
                />
              </>
            ) : (
              <>
                <circle cx="51" cy="34" r="3" fill="#334155" />
                <circle cx="69" cy="34" r="3" fill="#334155" />

                <path
                  d="M60 39 L76 43 L60 47 Z"
                  fill="#f97316"
                />

                <path
                  d="M50 49 Q60 57 70 49"
                  fill="none"
                  stroke="#475569"
                  strokeWidth="2"
                />
              </>
            )}

            <path
              d="M36 60 Q60 70 84 60"
              fill="none"
              stroke="#2861ed"
              strokeWidth="9"
            />

            <circle cx="60" cy="83" r="4" fill="#64748b" />
            <circle cx="60" cy="98" r="4" fill="#64748b" />
          </svg>

          <div
            aria-live="polite"
            className={`mt-2 rounded-full px-6 py-2 text-sm font-black transition-colors sm:text-base ${isGreen
                ? "bg-emerald-100 text-emerald-700"
                : isRed || phase === "failed"
                  ? "bg-red-100 text-red-700"
                  : "bg-blue-100 text-blue-700"
              }`}
          >
            {isGreen ? "🟢 " : isRed ? "🔴 " : ""}
            {status}
          </div>

        </div>

        {isReady ? (
          <div className="mt-6 flex flex-col items-center">

            <button
              type="button"
              disabled={disabled}
              onClick={onCollect}
              aria-label="Забрати чобіток"
              className="h-36 w-36 cursor-pointer touch-manipulation transition-transform hover:scale-110 active:scale-90 disabled:opacity-50 motion-safe:animate-pulse sm:h-48 sm:w-48"
            >
              <img
                src="/images/contest-boot.png"
                alt=""
                draggable={false}
                className="h-full w-full object-contain drop-shadow-xl"
              />
            </button>

            <p className="mt-4 text-center font-bold text-emerald-600">
              Вітаємо! Натисни на чобіток,
              щоб забрати його!
            </p>

          </div>
        ) : (
          <div
            tabIndex={0}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={releasePointer}
            onPointerCancel={releasePointer}
            onLostPointerCapture={releasePointer}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") {
                gameRef.current.last = null;
                gameRef.current.anchor = null;
              }
            }}
            onKeyDown={handleKeyDown}
            aria-label="Ігрове поле. Рухайтеся вгору на зелене світло."
            className={`relative mx-auto mt-6 h-80 w-full max-w-2xl touch-none select-none overflow-hidden rounded-3xl border-2 outline-none transition-colors duration-300 focus-visible:ring-4 focus-visible:ring-blue-300 sm:h-96 ${isGreen
                ? "cursor-crosshair border-emerald-300 bg-emerald-50"
                : isRed || phase === "failed"
                  ? "cursor-crosshair border-red-300 bg-red-50"
                  : "border-blue-100 bg-slate-100"
              }`}
            style={{
              backgroundImage: `
                                radial-gradient(
                                    circle,
                                    rgba(255,255,255,0.95) 2px,
                                    transparent 3px
                                ),
                                radial-gradient(
                                    circle,
                                    rgba(255,255,255,0.8) 3px,
                                    transparent 4px
                                )
                            `,
              backgroundSize: "25px 29px, 43px 47px",
              backgroundPosition: "0 0, 12px 15px",
            }}
          >

            <div className="pointer-events-none absolute bottom-[12%] left-1/2 top-[24%] w-1 -translate-x-1/2 border-l-2 border-dashed border-slate-300" />

            {phase !== "failed" && (
              <img
                src="/images/contest-boot.png"
                alt=""
                draggable={false}
                className="pointer-events-none absolute left-1/2 top-2 h-16 w-16 -translate-x-1/2 object-contain drop-shadow-lg sm:h-20 sm:w-20"
              />
            )}

            <div className="pointer-events-none absolute left-5 right-5 top-[23%] border-t-2 border-dashed border-emerald-400" />

            <span className="pointer-events-none absolute right-3 top-[25%] text-[10px] font-black uppercase text-emerald-600 sm:text-xs">
              Фініш
            </span>

            <div
              className="pointer-events-none absolute left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-blue-600 text-xl font-black text-white shadow-lg sm:h-14 sm:w-14"
              style={{
                top: `${88 - progress * 64}%`,
              }}
            >
              ↑
            </div>

            <div className="pointer-events-none absolute bottom-3 left-5 right-5 border-t-2 border-dashed border-slate-400" />

            <span className="pointer-events-none absolute bottom-6 right-3 text-[10px] font-black uppercase text-slate-400 sm:text-xs">
              Старт
            </span>

          </div>
        )}

        {phase === "idle" && (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              disabled={disabled}
              onClick={startGame}
              className="rounded-2xl bg-blue-600 px-8 py-3.5 font-black text-white shadow-lg transition hover:bg-blue-700 active:scale-95 disabled:opacity-50"
            >
              Почати гру
            </button>
          </div>
        )}

        <div className="mx-auto mt-6 max-w-sm">

          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Шлях до чобітка</span>
            <span>{Math.round(progress * 100)}%</span>
          </div>

          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-blue-100">
            <div
              className={`h-full rounded-full transition-all duration-150 ${isReady
                  ? "bg-emerald-500"
                  : isRed
                    ? "bg-red-500"
                    : "bg-blue-600"
                }`}
              style={{
                width: `${progress * 100}%`,
              }}
            />
          </div>

        </div>

      </div>

    </section>
  );
};
const Contacts = () => {
  const {
    canCollectBoots,
    hasFound,
    claimItem,
    claimingBootId,
  } = useContest();
  const [formData, setFormData] = useState({
    contact: "",
    name: "",
    type: "Пропозиція",
    comment: "",
  });

  const location = useLocation();

  const complaint =
    location.state?.chatComplaint ||
    location.state?.reviewComplaint;

  useEffect(() => {
    if (!complaint) return;

    setFormData((previous) => ({
      ...previous,

      // Ім'я власника профілю
      name: complaint.name || previous.name,

      // Телефон власника профілю
      contact: complaint.phone || previous.contact,

      // Тип звернення
      type: "Інше",

      // Автоматично підготовлена скарга
      comment: complaint.message || "",
    }));
  }, [complaint]);



  const [submitting, setSubmitting] =
    useState(false);
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) {
      return;
    }

    const contact =
      formData.contact.trim();

    const name =
      formData.name.trim();

    const comment =
      formData.comment.trim();

    if (!contact) {
      return;
    }

    setSubmitting(true);

    try {
      const visitorId = getVisitorId();

      // Очікуємо завершення перевірки авторизації
      await auth.authStateReady();

      const currentUser = auth.currentUser;

      const userUid = currentUser?.uid || null;

      const limitRef = doc(
        db,
        "feedbackLimits",
        visitorId
      );

      const feedbackRef = doc(
        collection(db, "feedback")
      );


      await runTransaction(
        db,
        async (transaction) => {

          const limitSnapshot =
            await transaction.get(
              limitRef
            );

          const now = new Date();

          const periodMilliseconds =
            FEEDBACK_LIMIT_HOURS *
            60 *
            60 *
            1000;

          let attemptsLeft =
            MAX_FEEDBACK_PER_DAY;

          let periodStartedAt = now;

          let periodEndsAt =
            new Date(
              now.getTime() +
              periodMilliseconds
            );

          if (limitSnapshot.exists()) {
            const limitData =
              limitSnapshot.data();

            const savedPeriodEndsAt =
              limitData.periodEndsAt
                ?.toDate?.();

            const periodIsActive =
              savedPeriodEndsAt &&
              savedPeriodEndsAt.getTime() >
              now.getTime();

            if (periodIsActive) {
              attemptsLeft = Number(
                limitData.attemptsLeft ??
                0
              );

              periodStartedAt =
                limitData
                  .periodStartedAt
                  ?.toDate?.() ||
                now;

              periodEndsAt =
                savedPeriodEndsAt;
            }
          }

          if (attemptsLeft <= 0) {
            const limitError =
              new Error(
                "FEEDBACK_LIMIT_EXCEEDED"
              );

            limitError.code =
              "FEEDBACK_LIMIT_EXCEEDED";

            throw limitError;
          }

          const newAttemptsLeft =
            attemptsLeft - 1;

          transaction.set(
            feedbackRef,
            {
              contact,
              name,
              type: formData.type,
              comment,

              status: "new",

              // Ідентифікація відправника
              userUid,
              senderType: userUid ? "user" : "guest",

              visitorId,

              createdAt: serverTimestamp(),
            }
          );

          transaction.set(
            limitRef,
            {
              visitorId,

              attemptsLeft:
                newAttemptsLeft,

              maximumAttempts:
                MAX_FEEDBACK_PER_DAY,

              periodStartedAt,
              periodEndsAt,

              lastSubmissionAt:
                serverTimestamp(),

              updatedAt:
                serverTimestamp(),
            },
            {
              merge: true,
            }
          );

          return {
            attemptsLeft:
              newAttemptsLeft,
          };
        }
      );

      setFormData({
        contact: "",
        name: "",
        type: "Пропозиція",
        comment: "",
      });

      await Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title:
          "Ваше повідомлення успішно надіслано",
        showConfirmButton: false,
        timer: 2500,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error(
        "Помилка надсилання звернення:",
        error
      );

      if (
        error?.code ===
        "FEEDBACK_LIMIT_EXCEEDED" ||
        error?.message ===
        "FEEDBACK_LIMIT_EXCEEDED"
      ) {
        await Swal.fire({
          icon: "info",
          title:
            "Ліміт звернень вичерпано",
          text:
            "Ви вже надіслали 3 звернення протягом 24 годин. Спробуйте пізніше.",
          confirmButtonText:
            "Зрозуміло",
          confirmButtonColor:
            "#2563eb",
        });

        return;
      }

      await Swal.fire({
        toast: true,
        position: "top-end",
        icon: "error",
        title:
          "Не вдалося надіслати повідомлення",
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1">
        {/* Заголовок сторінки */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-20">
            <span className="text-sm font-bold uppercase tracking-[0.2em] text-blue-600">
              Зворотний зв’язок
            </span>

            <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">
              Контакти
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-slate-600">
              Напишіть нам, якщо маєте пропозицію, помітили проблему в
              роботі сайту або хочете поставити запитання.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-12">
            {/* Контактна інформація */}
            <div className="space-y-6">
              <div className="rounded-3xl border border-blue-100 bg-blue-50 p-7 sm:p-8">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white">
                  <svg
                    className="h-7 w-7"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect
                      width="20"
                      height="16"
                      x="2"
                      y="4"
                      rx="2"
                    />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </div>

                <h2 className="mt-6 text-2xl font-black text-slate-950">
                  Електронна пошта
                </h2>

                <p className="mt-3 text-base leading-7 text-slate-600">
                  Ви також можете зв’язатися з нами безпосередньо через
                  електронну пошту.
                </p>

                <a
                  href="mailto:rboard@example.com"
                  className="mt-5 inline-flex items-center gap-2 text-lg font-bold text-blue-600 transition hover:text-blue-700"
                >
                  rakhivboardinfo@gmail.com

                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M5 12h14" />
                    <path d="m13 6 6 6-6 6" />
                  </svg>
                </a>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
                <h2 className="text-xl font-bold text-slate-950">
                  Коли варто написати?
                </h2>

                <div className="mt-6 space-y-5">
                  <div className="flex gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                      </svg>
                    </span>

                    <div>
                      <h3 className="font-bold text-slate-900">
                        Маєте пропозицію
                      </h3>

                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        Поділіться ідеєю щодо розвитку або покращення
                        сервісу.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600">
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 8v4" />
                        <path d="M12 16h.01" />
                      </svg>
                    </span>

                    <div>
                      <h3 className="font-bold text-slate-900">
                        Виникла проблема
                      </h3>

                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        Повідомте про помилку або неправильну роботу
                        сайту.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-100 text-purple-600">
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <path d="M9.1 9a3 3 0 1 1 5.83 1c0 2-3 2-3 4" />
                        <path d="M12 18h.01" />
                      </svg>
                    </span>

                    <div>
                      <h3 className="font-bold text-slate-900">
                        Маєте запитання
                      </h3>

                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        Напишіть нам з будь-якого іншого питання щодо
                        роботи RBoard.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Форма */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:p-10">
              <div>
                <h2 className="text-3xl font-black tracking-tight text-slate-950">
                  Напишіть нам
                </h2>

                <p className="mt-3 text-base leading-7 text-slate-600">
                  Заповніть форму, і ми зможемо зв’язатися з вами після
                  обробки повідомлення.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-8 space-y-6">
                <div>
                  <label
                    htmlFor="contact"
                    className="mb-2 block text-sm font-bold text-slate-800"
                  >
                    Номер телефону або електронна пошта
                    <span className="ml-1 text-red-500">*</span>
                  </label>

                  <input
                    id="contact"
                    name="contact"
                    type="text"
                    value={formData.contact}
                    onChange={handleChange}
                    placeholder="+380... або example@email.com"
                    required
                    className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="name"
                    className="mb-2 block text-sm font-bold text-slate-800"
                  >
                    Ваше ім’я
                    <span className="ml-2 font-normal text-slate-400">
                      необов’язково
                    </span>
                  </label>

                  <input
                    id="name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Як до вас звертатися?"
                    className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="type"
                    className="mb-2 block text-sm font-bold text-slate-800"
                  >
                    Тип звернення
                    <span className="ml-1 text-red-500">*</span>
                  </label>

                  <div className="relative">
                    <select
                      id="type"
                      name="type"
                      value={formData.type}
                      onChange={handleChange}
                      required
                      className="h-14 w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 px-4 pr-12 text-base text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                    >
                      <option value="Пропозиція">Пропозиція</option>
                      <option value="Проблеми з сайтом">
                        Проблеми з сайтом
                      </option>
                      <option value="Інше">Інше</option>
                    </select>

                    <svg
                      className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="comment"
                    className="mb-2 block text-sm font-bold text-slate-800"
                  >
                    Коментар
                    <span className="ml-2 font-normal text-slate-400">
                      необов’язково
                    </span>
                  </label>

                  <div className="relative">
                    <textarea
                      id="comment"
                      name="comment"
                      value={formData.comment}
                      onChange={handleChange}
                      placeholder="Опишіть вашу пропозицію або проблему..."
                      rows={6}
                      className="block w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-base leading-7 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                    />

                    {canCollectBoots && !hasFound("d6w2p8m5k3") && (
                      <button
                        type="button"
                        disabled={Boolean(claimingBootId)}
                        onClick={() => claimItem("d6w2p8m5k3")}
                        aria-label="Забрати чобіток"
                        className="absolute left-1/2 top-1/2 z-10 h-20 w-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-24 sm:w-24"
                      >
                        <img
                          src="/images/contest-boot.png"
                          alt=""
                          draggable={false}
                          className="h-full w-full object-contain drop-shadow-md"
                        />
                      </button>
                    )}
                  </div>


                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 text-base font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting
                    ? "Надсилання..."
                    : "Відправити"}

                  {!submitting && (
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="m22 2-7 20-4-9-9-4Z" />
                      <path d="M22 2 11 13" />
                    </svg>
                  )}
                </button>
              </form>
            </div>
          </div>
        </section>
        {canCollectBoots && !hasFound("v7r2n9k5m3") && (
          <SnowmanChallenge
            onCollect={() => claimItem("v7r2n9k5m3")}
            disabled={Boolean(claimingBootId) || submitting}
          />
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Contacts;