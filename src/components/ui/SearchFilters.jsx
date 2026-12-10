
import { useEffect } from "react";
import { Heart, X } from "lucide-react";
import { useContest } from "../../context/ContestContext";
const categories = [
  "Усі",
  "Продаж",
  "Купівля",
  "Оренда",
  "Послуга",
  "Робота",
  "Питання",
  "Обмін",
  "Віддам безкоштовно",
  "Загублено / знайдено",
  "Подія",
  "Оголошення громади",
  "Інше",
];

const SearchFilters = ({
  search,
  setSearch,
  searchPlaceholder,
  activeCategory,
  setActiveCategory,
  sortOrder,
  setSortOrder,
  viewMode,
  setViewMode,
  onOpenReels,
  canSeeFavorites = false,
  favoritesRoleLoading = false,
}) => {
  const {
    canCollectBoots,
    hasFound,
    claimItem,
    claimingBootId,
  } = useContest();

  // Якщо користувач не має доступу до обраного,
  // скидаємо категорію на "Усі".
  useEffect(() => {
    if (
      !favoritesRoleLoading &&
      !canSeeFavorites &&
      activeCategory === "Обрані"
    ) {
      setActiveCategory("Усі");
    }
  }, [
    favoritesRoleLoading,
    canSeeFavorites,
    activeCategory,
    setActiveCategory,
  ]);

  // Категорію "Обрані" бачать тільки
  // звичайні авторизовані користувачі.
  const visibleCategories = canSeeFavorites
    ? [...categories, "Обрані"]
    : categories;



  const hasActiveFilters =
    search.trim() !== "" ||
    activeCategory !== "Усі" ||
    sortOrder !== "newest";

  const handleResetFilters = () => {
    setSearch("");
    setActiveCategory("Усі");
    setSortOrder("newest");
  };

  return (
    <section className="mt-9">
      {/* Пошук */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        {/* Пошук */}
        <div className="relative flex-1">
          <svg
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-tertiary"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={searchPlaceholder}
            className="h-11 w-full rounded-xl border border-border bg-input pl-12 pr-10 text-sm text-primary shadow-card outline-none transition placeholder:text-placeholder focus:border-accent focus:ring-4 focus:ring-accent/15"
          />

          {search.trim() !== "" && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Очистити пошук"
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-tertiary transition hover:bg-hover hover:text-primary"
            >
              <X size={16} strokeWidth={2} />
            </button>
          )}
        </div>

        {/* Сортування */}
        <div className="relative w-full lg:w-44">
          <select
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            className="h-11 w-full lg:w-44 appearance-none rounded-xl border border-border bg-input py-2 pl-4 pr-9 text-sm font-medium text-secondary shadow-card outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15 dark:[color-scheme:dark]"
          >
            <option value="newest">Спочатку нові</option>
            <option value="oldest">Спочатку старі</option>
            <option value="alphabetical-asc">Від А до Я</option>
            <option value="alphabetical-desc">Від Я до А</option>
            <option value="views-desc">Найпопулярніші</option>
            <option value="views-asc">Найменше переглядів</option>
          </select>

          <svg
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-tertiary"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>

        {/* Скинути */}
        <button
          type="button"
          onClick={handleResetFilters}
          disabled={!hasActiveFilters}
          className="h-11 shrink-0 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-secondary shadow-card transition hover:bg-accent-soft hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
        >
          Скинути все
        </button>

        {/* Список / Сітка */}
        <div className="hidden h-11 shrink-0 rounded-xl bg-surface p-1 shadow-card sm:flex">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`flex items-center gap-2 rounded-lg px-3 text-sm font-medium transition ${viewMode === "list"
              ? "bg-brand text-on-brand"
              : "text-secondary hover:bg-hover"
              }`}
          >
            Список
          </button>

          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`flex items-center gap-2 rounded-lg px-3 text-sm font-medium transition ${viewMode === "grid"
              ? "bg-brand text-on-brand"
              : "text-secondary hover:bg-hover"
              }`}
          >
            Сітка
          </button>
        </div>
      </div>

      {/* Категорії */}
      {/* Категорії на мобільному */}
      <div className="relative mt-3 sm:hidden">
        <select
          value={activeCategory}
          onChange={(event) =>
            setActiveCategory(event.target.value)
          }
          className="h-11 w-full appearance-none rounded-xl border border-border bg-input py-2 pl-4 pr-10 text-sm font-medium text-secondary shadow-card outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15 dark:[color-scheme:dark]"
        >
          {visibleCategories.map((category) => (
            <option
              key={category}
              value={category}
            >
              {category}
            </option>
          ))}
        </select>

        <svg
          className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-tertiary"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>

      {/* Категорії на ПК */}
      <div className="mt-4 hidden flex-wrap justify-center gap-2 sm:flex">
        {visibleCategories.map((category) => {
          const isActive =
            activeCategory === category;

          return (
            <button
              key={category}
              type="button"
              onClick={() =>
                setActiveCategory(category)
              }
              className={`flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-medium transition ${isActive
                  ? "bg-brand text-on-brand shadow-card"
                  : "bg-surface text-secondary shadow-card hover:bg-hover hover:text-primary"
                }`}
            >
              {category === "Обрані" && (
                <Heart
                  size={15}
                  strokeWidth={2.4}
                  className="mr-1.5 fill-[#f35179] text-[#f35179]"
                />
              )}

              {category}
            </button>
          );
        })}
      </div>
      {/* Кнопка Reels — тільки мобільна версія */}
      {/* Кнопка Reels — тільки мобільна версія */}
      <div className="mt-3 sm:hidden">
        <button
          type="button"
          onClick={onOpenReels}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#833AB4] via-[#E1306C] to-[#F77737] px-4 text-xs font-semibold text-white shadow-sm transition active:scale-[0.98]"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="18" height="18" rx="4" />
            <path d="M3 9h18" />
            <path d="m8 3 3 6" />
            <path d="m15 3 3 6" />
            <path d="m10 12 5 3-5 3z" />
          </svg>

          <span>Режим Reels</span>
        </button>
      </div>
      {activeCategory === "Інше" &&
        canCollectBoots &&
        !hasFound("k8v3p6dkn4") && (
          <div className="mt-4 flex w-full justify-center">
            <button
              type="button"
              disabled={Boolean(claimingBootId)}
              onClick={() => claimItem("k8v3p6dkn4")}
              aria-label="Забрати чобіток"
              className="h-24 w-24 cursor-pointer transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-32 sm:w-32"
            >
              <img
                src="/images/contest-boot.png"
                alt=""
                draggable={false}
                className="h-full w-full object-contain drop-shadow-lg"
              />
            </button>
          </div>
        )}
    </section>
  );
};

export default SearchFilters;