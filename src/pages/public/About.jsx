import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";
import Swal from "sweetalert2";
import backgroundImage from "../../image/background.webp";
import backgroundAutumn from "../../image/background-autumn.webp";
import backgroundWinter from "../../image/background-winter.webp";
import { useContest } from "../../context/ContestContext";

const getSeasonBackground = () => {
  const month = new Date().getMonth();

  if (month >= 8 && month <= 10) {
    return backgroundAutumn;
  }

  if (month === 11 || month <= 1) {
    return backgroundWinter;
  }

  return backgroundImage;
};

const movingColors = [
  120, 48, 216, 72, 168,
  312, 96, 264, 0, 144,
  24, 288, 192, 336, 240,
];

const MovingToast = Swal.mixin({
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  timer: 1800,
  timerProgressBar: true,
});
const About = () => {

  const {
    canCollectBoots,
    hasFound,
    claimItem,
    claimingBootId,
  } = useContest();
  const seasonBackground = getSeasonBackground();
const handleMovingItem = async (color) => {
  if (
    !canCollectBoots ||
    hasFound("w8k3n6v2r7") ||
    claimingBootId
  ) {
    return;
  }

  if (color !== 0) {
    MovingToast.fire({
      icon: "error",
      title: "Не той чобіток!",
      text: "Спробуй ще раз 😄",
    });

    return;
  }

  await claimItem("w8k3n6v2r7");
};
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-page">
      <Navbar />

      <main className="flex-1">
        
        <section
          className="relative flex min-h-[360px] items-center justify-center bg-cover bg-center bg-no-repeat sm:min-h-[430px] md:min-h-[500px] md:bg-fixed"
          style={{
            backgroundImage: `url(${seasonBackground})`,
          }}
        >
          <div className="absolute inset-0 bg-slate-950/50" />

          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-slate-950/40" />

          <div className="relative z-10 mx-auto max-w-5xl px-5 text-center sm:px-6">


            <div className="flex items-center justify-center gap-3 sm:gap-4">

              <h1 className="text-4xl font-black tracking-tight text-white sm:text-6xl md:text-7xl">
                Про нас
              </h1>

              {canCollectBoots && !hasFound("f3k8b5r2m7") && (
                <button
                  type="button"
                  disabled={Boolean(claimingBootId)}
                  onClick={() => claimItem("f3k8b5r2m7")}
                  aria-label="Забрати чобіток"
                  className="h-12 w-12 shrink-0 cursor-pointer transition-transform hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-16 sm:w-16 md:h-20 md:w-20"
                >
                  <img
                    src="/images/contest-boot.png"
                    alt=""
                    draggable={false}
                    className="h-full w-full object-contain drop-shadow-lg"
                  />
                </button>
              )}

            </div>
            <p className="mx-auto mt-5 max-w-4xl text-lg font-medium leading-8 text-white sm:mt-7 sm:text-2xl sm:leading-10 md:text-3xl md:leading-[1.4]">
              Локальний сервіс оголошень для жителів Рахова та
              Рахівського району
            </p>
          </div>
        </section>


        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
          <div className="grid items-center gap-8 sm:gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-accent sm:text-sm">
                Про сервіс
              </span>

              <h2 className="mt-3 text-2xl font-black tracking-tight text-primary sm:text-4xl">
                Усе необхідне — у вашому місті та поруч
              </h2>

              <p className="mt-5 text-base leading-7 text-secondary sm:mt-6 sm:text-lg sm:leading-8">
                RBoard — це локальна дошка оголошень, створена для
                жителів Рахова та Рахівського району. Тут можна швидко
                знайти актуальні пропозиції, товари, послуги, житло в
                оренду та інші корисні оголошення.
              </p>

              <p className="mt-3 text-base leading-7 text-secondary sm:mt-4 sm:text-lg sm:leading-8">
                Сервіс допомагає знаходити потрібне неподалік, напряму
                зв’язуватися з авторами оголошень і пропонувати власні
                товари або послуги місцевим жителям.
              </p>
            </div>


            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
              <div className="rounded-2xl border border-blue-100 dark:border-accent-border bg-accent-soft p-5 shadow-sm dark:shadow-card sm:col-span-2 sm:rounded-3xl sm:p-7">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white sm:h-12 sm:w-12 sm:rounded-2xl">
                  <svg
                    className="h-5 w-5 sm:h-6 sm:w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                </div>

                <h3 className="mt-4 text-lg font-bold text-primary sm:mt-5 sm:text-xl">
                  Знаходьте потрібні пропозиції
                </h3>

                <p className="mt-2 text-sm leading-6 text-secondary sm:mt-3 sm:text-base sm:leading-7">
                  Використовуйте пошук і категорії, щоб швидко знаходити
                  актуальні оголошення в Рахові та населених пунктах
                  району.
                </p>
              </div>


              <div className="rounded-2xl border border-emerald-100 bg-emerald-50 dark:border-success-border dark:bg-success-soft p-5 shadow-sm dark:shadow-card sm:rounded-3xl sm:p-7">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-success sm:h-12 sm:w-12 sm:rounded-2xl">
                  <svg
                    className="h-5 w-5 sm:h-6 sm:w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                  </svg>
                </div>

                <h3 className="mt-4 text-lg font-bold text-primary sm:mt-5 sm:text-xl">
                  Додавайте оголошення
                </h3>

                <p className="mt-2 text-sm leading-6 text-secondary sm:mt-3 sm:text-base sm:leading-7">
                  Розміщуйте власні товари, послуги та інші пропозиції
                  для жителів вашого району.
                </p>
              </div>


              <div className="rounded-2xl border border-orange-100 bg-orange-50 dark:border-warning-border dark:bg-warning-soft p-5 shadow-sm dark:shadow-card sm:rounded-3xl sm:p-7">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-warning  sm:h-12 sm:w-12 sm:rounded-2xl">
                  <svg
                    className="h-5 w-5 sm:h-6 sm:w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                </div>

                <h3 className="mt-4 text-lg font-bold text-primary sm:mt-5 sm:text-xl">
                  Локальні пропозиції
                </h3>

                <p className="mt-2 text-sm leading-6 text-secondary sm:mt-3 sm:text-base sm:leading-7">
                  Оголошення орієнтовані саме на Рахів і населені пункти
                  Рахівського району.
                </p>
              </div>
            </div>
          </div>
        </section>


        <section className="border-y border-border bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">

            <div className="overflow-hidden rounded-3xl border border-blue-100 dark:border-accent-border
bg-gradient-to-br from-blue-50 via-white to-indigo-50
dark:from-accent-soft dark:via-surface dark:to-elevated
shadow-sm dark:shadow-card sm:rounded-[32px]">
              <div className="grid items-center gap-6 px-5 py-7 sm:gap-10 sm:px-10 sm:py-10 lg:grid-cols-[1fr_0.7fr] lg:px-14 lg:py-14">
                <div>
                  <span className="inline-flex rounded-full bg-blue-100 dark:bg-accent-soft px-3 py-1.5 text-xs font-bold 	text-blue-700 dark:text-accent sm:px-4 sm:py-2 sm:text-sm">
                    Розміщення оголошень
                  </span>

                  <h2 className="mt-4 text-2xl font-black tracking-tight text-primary sm:mt-5 sm:text-4xl">
                    До трьох оголошень без реєстрації
                  </h2>

                  <p className="mt-4 text-base leading-7 text-secondary sm:mt-5 sm:max-w-2xl sm:text-lg sm:leading-8">
                    Користувачі без облікового запису можуть
                    опублікувати до трьох оголошень протягом одного
                    тижня.
                  </p>

                  <p className="mt-3 text-base leading-7 text-secondary sm:mt-4 sm:max-w-2xl sm:text-lg sm:leading-8">
                    Після досягнення цього обмеження для розміщення нових
                    оголошень потрібно буде зареєструватися або
                    дочекатися початку нового тижневого періоду.
                  </p>
                </div>


                <div className="rounded-2xl border border-blue-100 dark:border-accent-border bg-elevated p-5 shadow-lg shadow-blue-100/50 dark:shadow-black/30 sm:rounded-3xl sm:p-8">
                  <div className="flex items-end gap-3">
                    <span className="text-6xl font-black tracking-tight text-accent sm:text-7xl">
                      3
                    </span>

                    <span className="pb-2 text-lg font-bold text-slate-800 dark:text-primary sm:pb-3 sm:text-xl">
                      оголошення
                    </span>
                  </div>

                  <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-blue-100 dark:bg-accent-soft sm:mt-6 sm:h-3">
                    <div className="h-full w-full rounded-full bg-brand" />
                  </div>

                  <p className="mt-4 text-sm leading-6 text-secondary sm:mt-5 sm:text-base sm:leading-7">
                    Максимальна кількість публікацій без реєстрації
                    протягом одного тижня.
                  </p>
                </div>
              </div>
            </div>


            <div className="mt-4 overflow-hidden rounded-3xl border border-blue-100 dark:border-accent-border
bg-gradient-to-br from-blue-50 via-white to-indigo-50
dark:from-accent-soft dark:via-surface dark:to-elevated
shadow-sm dark:shadow-card sm:mt-6 sm:rounded-[32px]">
              <div className="grid items-center gap-5 px-5 py-7 sm:gap-8 sm:px-10 sm:py-8 lg:grid-cols-[0.35fr_1fr] lg:px-14 lg:py-10">

                <div className="flex items-end gap-3 border-b border-blue-100 dark:border-accent-border pb-5 sm:border-0 sm:pb-0 lg:block">
                  <span className="text-7xl font-black leading-none tracking-tight text-accent sm:text-8xl lg:text-9xl">
                    7
                  </span>

                  <span className="pb-1 text-2xl font-black text-slate-800 dark:text-primary sm:pb-2 sm:text-3xl lg:pb-3 lg:text-4xl">
                    днів
                  </span>
                </div>


                <div>
                  <span className="inline-flex rounded-full bg-blue-100 dark:bg-accent-soft px-3 py-1.5 text-xs font-bold 	text-blue-700 dark:text-accent sm:px-4 sm:py-2 sm:text-sm">
                    Термін публікації
                  </span>

                  <h3 className="mt-4 text-2xl font-black tracking-tight text-primary sm:text-3xl">
                    Оголошення активне протягом 7 днів
                  </h3>

                  <p className="mt-3 text-base leading-7 text-secondary sm:mt-4 sm:text-lg sm:leading-8">
                    Після публікації оголошення буде доступне на
                    платформі протягом 7 днів. Після завершення цього
                    терміну воно буде автоматично видалене.
                  </p>

                  <div className="mt-4 rounded-xl border border-blue-100 dark:border-accent-border bg-surface/80 px-4 py-3 sm:mt-5 sm:rounded-2xl sm:px-5 sm:py-4">
                    <p className="text-sm font-medium leading-6 text-secondary">
                      Якщо потрібно продовжити термін розміщення
                      оголошення, зверніться до адміністрації RBoard.
                    </p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </section>
{canCollectBoots && !hasFound("w8k3n6v2r7") && (
  <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">

    <style>{`
      @keyframes rboardMovingLine {
        from {
          transform: translateX(-50%);
        }
        to {
          transform: translateX(0);
        }
      }

      .rboard-moving-line {
        animation: rboardMovingLine 12s linear infinite;
        will-change: transform;
      }

      @media (prefers-reduced-motion: reduce) {
        .rboard-moving-line {
          animation: none;
          transform: none;
          will-change: auto;
        }
      }
    `}</style>

    <div className="overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-blue-50 to-indigo-50 py-6 shadow-sm sm:py-8">

      <div className="px-4 text-center">
        <h2 className="text-xl font-black text-primary sm:text-3xl">
          Спіймай справжній чобіток!
        </h2>

        <p className="mt-2 text-sm leading-6 text-tertiary sm:text-base">
          Встигни натиснути на чобіток в оригінальних
          кольорах RBoard!
        </p>
      </div>

      <div className="relative mt-6 overflow-hidden border-y border-blue-100 bg-white/70 py-4 sm:py-6">

        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-5 bg-gradient-to-r from-blue-50 to-transparent sm:w-12" />

        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-5 bg-gradient-to-l from-blue-50 to-transparent sm:w-12" />

        <div className="rboard-moving-line flex w-max motion-reduce:w-full">

          {[0, 1].map((group) => (
            <div
              key={group}
              className={`flex shrink-0 items-center gap-3 pr-3 sm:gap-4 sm:pr-4 ${
                group === 1
                  ? "motion-reduce:hidden"
                  : "motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:pr-0"
              }`}
            >
              {movingColors.map((color, index) => (
                <button
                  key={`${group}-${index}`}
                  type="button"
                  disabled={Boolean(claimingBootId)}
                  onClick={() => handleMovingItem(color)}
                  aria-label="Перевірити чобіток"
                  tabIndex={group === 1 ? -1 : 0}
                  className="flex h-16 w-16 shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center transition-transform duration-200 hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-24 sm:w-24"
                >
                  <img
                    src="/images/contest-boot.png"
                    alt=""
                    draggable={false}
                    style={{
                      filter: `hue-rotate(${color}deg)`,
                    }}
                    className="pointer-events-none h-full w-full object-contain drop-shadow-md"
                  />
                </button>
              ))}
            </div>
          ))}

        </div>
      </div>

      <p className="mt-4 px-4 text-center text-xs font-medium text-slate-400 dark:text-tertiary sm:text-sm">
        Перевір свою уважність та швидкість реакції!
      </p>

    </div>
  </section>
)}

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
          <div className="text-center">
            <h2 className="text-3xl font-black tracking-tight text-primary sm:text-5xl">
              Як це працює
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:mt-12 sm:gap-6 md:grid-cols-3">

            <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm dark:shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lg dark:hover:shadow-elevated sm:rounded-3xl sm:p-8">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-lg font-black text-white sm:h-12 sm:w-12 sm:text-xl">
                1
              </span>

              <h3 className="mt-4 text-xl font-bold text-primary sm:mt-6 sm:text-2xl">
                Знайдіть оголошення
              </h3>

              <p className="mt-3 text-base leading-7 text-secondary sm:mt-4 sm:text-lg sm:leading-8">
                Введіть назву потрібного товару або послуги та оберіть
                відповідну категорію.
              </p>
            </div>


            <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm dark:shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lg dark:hover:shadow-elevated sm:rounded-3xl sm:p-8">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-lg font-black text-white sm:h-12 sm:w-12 sm:text-xl">
                2
              </span>

              <h3 className="mt-4 text-xl font-bold text-primary sm:mt-6 sm:text-2xl">
                Перегляньте пропозицію
              </h3>

              <p className="mt-3 text-base leading-7 text-secondary sm:mt-4 sm:text-lg sm:leading-8">
                Ознайомтеся з описом, місцем розташування та контактною
                інформацією автора.
              </p>
            </div>


            <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm dark:shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lg dark:hover:shadow-elevated sm:rounded-3xl sm:p-8">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-lg font-black text-white sm:h-12 sm:w-12 sm:text-xl">
                3
              </span>

              <h3 className="mt-4 text-xl font-bold text-primary sm:mt-6 sm:text-2xl">
                Додайте своє
              </h3>

              <p className="mt-3 text-base leading-7 text-secondary sm:mt-4 sm:text-lg sm:leading-8">
                Створіть власне оголошення та запропонуйте товар або
                послугу жителям Рахова та району.
              </p>
            </div>

          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};


export default About;