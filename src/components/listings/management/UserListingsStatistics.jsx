import {
  useMemo,
  useState,
  useEffect,
  useRef,
  useCallback,
  useId,
} from "react";

import { createPortal } from "react-dom";

import {
  Files,
  CheckCircle2,
  Eye,
  BarChart3,
  ChartNoAxesCombined,
  Maximize2,
  X,
  PieChart as PieChartIcon,
  CalendarDays,
  TrendingUp,
  Trophy,
} from "lucide-react";

import {
  Cell,
  Pie,
  PieChart,
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

import { useContest } from "../../../context/ContestContext";

import {
  getListingDate,
  isListingExpired,
} from "../../../utils/listings/userManagedListingUtils";


// ==========================================
// КОНФІГУРАЦІЯ
// ==========================================

const CHART_COLORS = [
  "#2861ed",
  "#38bdf8",
  "#14b8a6",
  "#34d399",
  "#fbbf24",
  "#fb923c",
  "#a78bfa",
  "#f472b6",
  "#94a3b8",
  "#818cf8",
  "#2dd4bf",
  "#e879f9",
];

const STATUS_COLORS = {
  approved: "#10b981",
  pending: "#f59e0b",
  cancelled: "#ef4444",
  expired: "#94a3b8",
  other: "#a78bfa",
};

const EMPTY_LISTINGS = [];

const numberFormatter = new Intl.NumberFormat("uk-UA");

const formatNumber = (value) =>
  numberFormatter.format(value || 0);

const getViews = (listing) => {
  const value = Number(listing?.views ?? 0);

  return Number.isFinite(value) && value > 0
    ? value
    : 0;
};

const getPercent = (value, total) =>
  total > 0
    ? Math.round((value / total) * 1000) / 10
    : 0;

const getLocalDateKey = (date) => {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
};


// ==========================================
// КНОПКА РОЗГОРТАННЯ
// ==========================================

const ExpandButton = ({ onClick, title }) => (

  <button
    type="button"
    onClick={onClick}
    title={`Розгорнути: ${title}`}
    aria-label={`Розгорнути: ${title}`}
    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-tertiary transition hover:border-accent-border hover:bg-accent-soft hover:text-accent"
  >
    <Maximize2
      size={15}
      strokeWidth={1.8}
    />
  </button>

);


// ==========================================
// КАРТКА ПОКАЗНИКА
// ==========================================

const StatisticCard = ({
  title,
  value,
  description,
  Icon,
  color = "text-accent",
  background = "bg-accent-soft",
}) => (

  <div className="min-w-0 rounded-xl border border-border bg-surface p-3 shadow-card sm:p-4">

    <div className="flex items-center gap-2">

      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${background} ${color}`}>

        <Icon
          size={17}
          strokeWidth={1.8}
        />

      </div>

      <p className="min-w-0 text-xs font-medium text-tertiary sm:text-sm">

        {title}

      </p>

    </div>

    <p className={`mt-3 break-words text-xl font-semibold tabular-nums tracking-tight sm:text-2xl ${color}`}>

      {formatNumber(value)}

    </p>

    <p className="mt-1 text-[11px] leading-4 text-tertiary sm:text-xs">

      {description}

    </p>

  </div>

);


// ==========================================
// КОНТЕЙНЕР ГРАФІКА
// ==========================================

const ChartCard = ({
  title,
  description,
  Icon,
  onExpand,
  children,
}) => (

  <section className="min-w-0 rounded-xl border border-border bg-surface p-3 shadow-card">

    <div className="mb-3 flex items-start justify-between gap-3">

      <div className="flex min-w-0 items-start gap-2.5">

        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">

          <Icon
            size={17}
            strokeWidth={1.8}
          />

        </div>

        <div className="min-w-0">

          <h3 className="text-xs font-medium text-primary sm:text-sm">

            {title}

          </h3>

          <p className="mt-0.5 text-xs leading-5 text-tertiary">

            {description}

          </p>

        </div>

      </div>

      <ExpandButton
        onClick={onExpand}
        title={title}
      />

    </div>

    {children}

  </section>

);


// ==========================================
// ВІДСУТНІСТЬ ДАНИХ
// ==========================================

const EmptyChart = ({
  message = "Немає даних",
  description,
}) => (

  <div className="flex h-full min-h-[140px] flex-col items-center justify-center gap-1.5 rounded-xl bg-muted px-3 text-center">

    <BarChart3
      size={25}
      strokeWidth={1.5}
      className="text-tertiary/50"
    />

    <p className="text-sm text-tertiary">

      {message}

    </p>

    {description && (

      <p className="text-xs text-tertiary">

        {description}

      </p>

    )}

  </div>

);


// ==========================================
// TOOLTIP ГРАФІКІВ
// ==========================================

const ChartTooltip = ({
  active,
  payload,
}) => {

  if (!active || !payload?.length) {
    return null;
  }

  const item = payload[0]?.payload;

  if (!item) {
    return null;
  }

  const value = item.value ?? item.count ?? 0;

  return (

    <div className="rounded-xl border border-border bg-elevated px-3 py-2.5 shadow-elevated">

      <p className="text-xs text-tertiary">

        {item.fullDate || item.name}

      </p>

      <div className="mt-1 flex items-center gap-2">

        {item.color && (

          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: item.color,
            }}
          />

        )}

        <span className="text-sm font-medium text-primary">

          {formatNumber(value)}

        </span>

        <span className="text-xs text-tertiary">

          оголошень

        </span>

      </div>

      {item.percent !== undefined && (

        <p className="mt-1 text-xs text-tertiary">

          {item.percent}% від загальної кількості

        </p>

      )}

    </div>

  );
};


// ==========================================
// ЛЕГЕНДА КІЛЬЦЕВОЇ ДІАГРАМИ
// ==========================================

const ChartLegend = ({
  data,
}) => (

  <div className="max-h-[100px] space-y-0.5 overflow-y-auto pr-1">

    {data.map((item) => (

      <div
        key={item.name}
        className="flex min-w-0 items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition hover:bg-muted"
      >

        <div className="flex min-w-0 items-center gap-2">

          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{
              backgroundColor: item.color,
            }}
          />

          <span
            title={item.name}
            className="truncate text-xs text-secondary"
          >

            {item.name}

          </span>

        </div>

        <div className="flex shrink-0 items-center gap-3">

          <span className="text-xs tabular-nums text-tertiary">

            {item.percent}%

          </span>

          <span className="min-w-[24px] text-right text-xs font-medium tabular-nums text-secondary">

            {formatNumber(item.value)}

          </span>

        </div>

      </div>

    ))}

  </div>

);


// ==========================================
// КІЛЬЦЕВА ДІАГРАМА
// ==========================================

const DonutChart = ({
  data,
  total,
  expanded = false,
  showLegend = true,
  showBoot = false,
  onClaimBoot,
  claimingBootId,
}) => {

  const chartData = data.filter(
    (item) => item.value > 0
  );

  return (

    <div className="min-w-0">

      <div
        className={`relative w-full ${expanded
          ? "h-[280px] sm:h-[360px]"
          : "h-[140px] sm:h-[155px]"
          }`}
      >

        {chartData.length > 0 ? (

          <ResponsiveContainer
            width="100%"
            height="100%"
          >

            <PieChart>

              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="62%"
                outerRadius="90%"
                paddingAngle={
                  chartData.length > 1 ? 2 : 0
                }
                stroke="none"
                isAnimationActive={false}
              >

                {chartData.map((item) => (

                  <Cell
                    key={item.name}
                    fill={item.color}
                  />

                ))}

              </Pie>

              <Tooltip
                content={<ChartTooltip />}
              />

            </PieChart>

          </ResponsiveContainer>

        ) : (

          <div className="flex h-full items-center justify-center">

            <div
              className={`rounded-full border-[15px] border-hover ${expanded
                ? "h-52 w-52"
                : "h-28 w-28"
                }`}
            />

          </div>

        )}


        {/* Центральна кількість */}

        {!showBoot && (

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

            <span
              className={`font-medium tabular-nums tracking-tight text-primary ${expanded
                ? "text-4xl"
                : "text-xl"
                }`}
            >

              {formatNumber(total)}

            </span>

            <span className="mt-0.5 text-[11px] text-tertiary">

              Оголошень

            </span>

          </div>

        )}


        {showBoot && (

          <button
            type="button"
            disabled={Boolean(claimingBootId)}
            onClick={onClaimBoot}
            aria-label="Забрати чобіток"
            className="absolute left-1/2 top-1/2 z-10 h-12 w-12 -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-14 sm:w-14"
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


      {showLegend && (

        chartData.length > 0 ? (

          <ChartLegend data={data} />

        ) : (

          <p className="py-2 text-center text-xs text-tertiary">

            Немає даних для відображення.

          </p>

        )

      )}

    </div>

  );
};


// ==========================================
// ВИБІР ПЕРІОДУ
// ==========================================

const PeriodSwitcher = ({
  value,
  onChange,
}) => (

  <div className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-muted p-0.5">

    {[7, 30, 90].map((days) => (

      <button
        key={days}
        type="button"
        onClick={() => onChange(days)}
        aria-pressed={value === days}
        className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition ${value === days

          ? "bg-surface text-accent shadow-card dark:bg-accent-soft"

          : "text-tertiary hover:text-primary"
          }`}
      >

        {days} д.

      </button>

    ))}

  </div>

);


// ==========================================
// ГРАФІК СТВОРЕННЯ ОГОЛОШЕНЬ
// ==========================================

const PublicationChart = ({
  data,
  period,
  onPeriodChange,
  expanded = false,
}) => {

  const gradientId = useId().replace(
    /[^a-zA-Z0-9_-]/g,
    ""
  );

  const total = data.reduce(
    (sum, item) => sum + item.count,
    0
  );

  return (

    <div className="min-w-0">

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">

        <div>

          <p className="text-xs text-tertiary">

            Створено за період

          </p>

          <p className="mt-1 text-xl font-medium tabular-nums text-accent">

            +{formatNumber(total)}

          </p>

        </div>

        <PeriodSwitcher
          value={period}
          onChange={onPeriodChange}
        />

      </div>


      <div className={
        expanded
          ? "h-[280px] w-full sm:h-[360px]"
          : "h-[140px] w-full sm:h-[155px]"
      }>

        <ResponsiveContainer
          width="100%"
          height="100%"
        >

          <AreaChart
            data={data}
            margin={{
              top: 8,
              right: 8,
              left: 0,
              bottom: 0,
            }}
          >

            <defs>

              <linearGradient
                id={gradientId}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >

                <stop
                  offset="0%"
                  stopColor="rgb(var(--color-accent))"
                  stopOpacity={0.18}
                />

                <stop
                  offset="100%"
                  stopColor="rgb(var(--color-accent))"
                  stopOpacity={0.01}
                />

              </linearGradient>

            </defs>

            <CartesianGrid
              stroke="rgb(var(--color-border))"
              strokeDasharray="3 4"
              vertical={false}
            />

            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              minTickGap={16}
              tick={{
                fill: "rgb(var(--color-tertiary))",
                fontSize: 10,
              }}
            />

            <YAxis
              width={28}
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
              domain={[0, (max) => Math.max(1, max)]}
              tick={{
                fill: "rgb(var(--color-tertiary))",
                fontSize: 10,
              }}
            />

            <Tooltip
              content={<ChartTooltip />}
              cursor={{
                stroke: "rgb(var(--color-accent-border))",
                strokeDasharray: "4 4",
              }}
            />

            <Area
              type="monotone"
              dataKey="count"
              stroke="rgb(var(--color-accent))"
              strokeWidth={2}
              fill={`url(#${gradientId})`}
              dot={false}
              activeDot={{
                r: 4,
                fill: "rgb(var(--color-accent))",
                stroke: "rgb(var(--color-surface))",
                strokeWidth: 2,
              }}
              isAnimationActive={false}
            />

          </AreaChart>

        </ResponsiveContainer>

      </div>

    </div>

  );
};


// ==========================================
// РЕЙТИНГ ОГОЛОШЕНЬ
// ==========================================

const PopularListings = ({
  listings,
  expanded = false,
}) => {

  const items = listings.slice(
    0,
    expanded ? 20 : 5
  );

  const maxViews = getViews(items[0]);

  if (!items.length) {

    return (

      <EmptyChart
        message="Переглядів поки немає"
        description="Тут з'являться популярні оголошення."
      />

    );
  }

  return (

    <div className={expanded ? "space-y-4" : "space-y-2"}>

      {items.map((listing, index) => {

        const views = getViews(listing);

        const width = maxViews > 0
          ? (views / maxViews) * 100
          : 0;

        return (

          <div key={listing.id}>

            <div className="mb-1.5 flex min-w-0 items-center gap-2">

              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-hover text-[10px] tabular-nums text-tertiary">

                {index + 1}

              </span>

              <div className="min-w-0 flex-1">

                <p
                  title={listing.title}
                  className={`text-xs text-secondary ${expanded
                    ? "break-words"
                    : "truncate"
                    }`}
                >

                  {listing.title || "Без назви"}

                </p>

                {expanded && (

                  <p className="mt-0.5 text-[11px] text-tertiary">

                    {listing.type || "Інше"}

                  </p>

                )}

              </div>

              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium tabular-nums text-accent">

                <Eye
                  size={13}
                  strokeWidth={1.8}
                />

                {formatNumber(views)}

              </span>

            </div>

            <div className="ml-8 h-1.5 overflow-hidden rounded-full bg-hover">

              <div
                className="h-full rounded-full bg-accent/70 transition-all"
                style={{
                  width: `${width}%`,
                }}
              />

            </div>

          </div>

        );

      })}

    </div>

  );
};


// ==========================================
// ДЕТАЛІ ДІАГРАМИ У МОДАЛЦІ
// ==========================================

const BreakdownTable = ({ data }) => (

  <div className="overflow-hidden rounded-xl border border-border">

    <table className="w-full table-fixed text-left text-xs">

      <thead className="bg-muted text-tertiary">

        <tr>

          <th className="w-1/2 px-3 py-3 font-medium">

            Назва

          </th>

          <th className="px-3 py-3 text-right font-medium">

            Кількість

          </th>

          <th className="px-3 py-3 text-right font-medium">

            Частка

          </th>

        </tr>

      </thead>

      <tbody className="divide-y divide-border">

        {data.map((item) => (

          <tr
            key={item.name}
            className="transition hover:bg-muted"
          >

            <td className="px-3 py-3">

              <div className="flex items-center gap-2">

                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor: item.color,
                  }}
                />

                <span className="break-words text-secondary">

                  {item.name}

                </span>

              </div>

            </td>

            <td className="px-3 py-3 text-right tabular-nums text-secondary">

              {formatNumber(item.value)}

            </td>

            <td className="px-3 py-3 text-right tabular-nums text-tertiary">

              {item.percent}%

            </td>

          </tr>

        ))}

      </tbody>

    </table>

  </div>

);


// ==========================================
// ДЕТАЛІ ПУБЛІКАЦІЙ ЗА ДАТАМИ
// ==========================================

const PublicationDetails = ({ data }) => {

  const activeDays = data.filter(
    (item) => item.count > 0
  ).reverse();

  if (!activeDays.length) {

    return (

      <div className="rounded-xl bg-muted p-4 text-center text-xs text-tertiary">

        За вибраний період оголошень не створювали.

      </div>

    );
  }

  return (

    <div className="overflow-hidden rounded-xl border border-border">

      <div className="flex justify-between bg-muted px-3 py-3 text-xs text-tertiary">

        <span>Дата</span>

        <span>Створено оголошень</span>

      </div>

      <div className="max-h-[240px] divide-y divide-border overflow-y-auto">

        {activeDays.map((item) => (

          <div
            key={item.key}
            className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
          >

            <span className="text-xs text-secondary">

              {item.fullDate}

            </span>

            <span className="text-xs font-medium tabular-nums text-accent">

              {formatNumber(item.count)}

            </span>

          </div>

        ))}

      </div>

    </div>

  );
};


// ==========================================
// МОДАЛЬНЕ ВІКНО ГРАФІКА
// ==========================================

const ChartDetailsModal = ({
  title,
  description,
  onClose,
  children,
}) => {

  const titleId = useId();

  const dialogRef = useRef(null);

  const closeRef = useRef(null);

  useEffect(() => {

    const previousOverflow =
      document.body.style.overflow;

    const previousFocus =
      document.activeElement;

    document.body.style.overflow = "hidden";

    closeRef.current?.focus();

    const handleKeyDown = (event) => {

      if (event.key === "Escape") {

        event.preventDefault();

        onClose();

        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const dialog = dialogRef.current;

      if (!dialog) {
        return;
      }

      const focusable = [
        ...dialog.querySelectorAll(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ),
      ].filter(
        (element) =>
          element.getClientRects().length > 0
      );

      const first = focusable[0];

      const last = focusable[
        focusable.length - 1
      ];

      if (!first) {
        return;
      }

      if (!dialog.contains(document.activeElement)) {

        event.preventDefault();

        first.focus();

      } else if (
        event.shiftKey &&
        document.activeElement === first
      ) {

        event.preventDefault();

        last.focus();

      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {

        event.preventDefault();

        first.focus();

      }

    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {

      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );

      if (previousFocus?.isConnected) {
        previousFocus.focus();
      }

    };

  }, [onClose]);


  return createPortal(

    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-overlay/50 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {

        if (
          event.target === event.currentTarget
        ) {
          onClose();
        }

      }}
    >

      <article
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-elevated"
      >

        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border p-4 sm:px-6">

          <div>

            <h2
              id={titleId}
              className="text-lg font-semibold text-primary"
            >

              {title}

            </h2>

            <p className="mt-1 text-xs leading-5 text-tertiary">

              {description}

            </p>

          </div>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Закрити графік"
            title="Закрити"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-tertiary transition hover:bg-hover hover:text-primary"
          >

            <X
              size={17}
              strokeWidth={1.8}
            />

          </button>

        </header>


        <div className="min-h-0 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6">

          {children}

        </div>


        <footer className="flex shrink-0 justify-end border-t border-border px-4 py-3 sm:px-6">

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border bg-muted px-4 py-2 text-xs font-medium text-secondary transition hover:bg-hover"
          >

            Закрити

          </button>

        </footer>

      </article>

    </div>,

    document.body
  );
};


// ==========================================
// ОСНОВНИЙ КОМПОНЕНТ СТАТИСТИКИ
// ==========================================

const UserListingsStatistics = ({
  listings = EMPTY_LISTINGS,
  onClose,
}) => {

  const {
    canCollectBoots,
    hasFound,
    claimItem,
    claimingBootId,
  } = useContest();


  const [period, setPeriod] =
    useState(30);

  const [expandedChart, setExpandedChart] =
    useState(null);

  const closeExpandedChart = useCallback(() => {

    setExpandedChart(null);

  }, []);


  const todayKey = getLocalDateKey(new Date());


  // ======================================
  // РОЗРАХУНОК СТАТИСТИКИ
  // ======================================

  const statistics = useMemo(() => {

    const total = listings.length;

    let approved = 0;

    let pending = 0;

    let cancelled = 0;

    let expired = 0;

    let other = 0;

    let totalViews = 0;

    let viewedListings = 0;

    const typeCounts = new Map();

    const rankedListings = [];


    listings.forEach((listing) => {

      // Статуси

      if (isListingExpired(listing)) {

        expired += 1;

      } else {

        switch (listing.status) {

          case "approved":
            approved += 1;
            break;

          case "pending":
            pending += 1;
            break;

          case "cancelled":
            cancelled += 1;
            break;

          default:
            other += 1;
        }

      }


      // Типи оголошень

      const type = listing.type || "Інше";

      typeCounts.set(
        type,
        (typeCounts.get(type) || 0) + 1
      );


      // Перегляди

      const views = getViews(listing);

      totalViews += views;

      if (views > 0) {

        viewedListings += 1;

        rankedListings.push(listing);

      }

    });


    const averageViews = total > 0
      ? Math.round(totalViews / total)
      : 0;


    const typeData = [...typeCounts.entries()]

      .map(([name, value]) => ({
        name,
        value,
      }))

      .sort(
        (first, second) =>
          second.value - first.value ||
          first.name.localeCompare(second.name, "uk-UA")
      )

      .map((item, index) => ({
        ...item,

        color: CHART_COLORS[
          index % CHART_COLORS.length
        ],

        percent: getPercent(
          item.value,
          total
        ),
      }));


    const statusData = [

      {
        name: "Активні",
        value: approved,
        color: STATUS_COLORS.approved,
      },

      {
        name: "На перевірці",
        value: pending,
        color: STATUS_COLORS.pending,
      },

      {
        name: "Відхилені",
        value: cancelled,
        color: STATUS_COLORS.cancelled,
      },

      {
        name: "Термін закінчено",
        value: expired,
        color: STATUS_COLORS.expired,
      },

      ...(other > 0 ? [{
        name: "Інші",
        value: other,
        color: STATUS_COLORS.other,
      }] : []),

    ].map((item) => ({

      ...item,

      percent: getPercent(
        item.value,
        total
      ),

    }));


    rankedListings.sort(
      (first, second) =>
        getViews(second) -
        getViews(first)
    );


    return {

      total,
      approved,
      pending,
      cancelled,
      expired,

      totalViews,
      averageViews,
      viewedListings,

      typeData,
      statusData,
      rankedListings,

    };

  }, [listings]);


  // ======================================
  // ПУБЛІКАЦІЇ ЗА ВИБРАНИЙ ПЕРІОД
  // ======================================

  const publicationData = useMemo(() => {

    const today = new Date(
      `${todayKey}T12:00:00`
    );

    const days = [];

    for (
      let index = period - 1;
      index >= 0;
      index--
    ) {

      const date = new Date(today);

      date.setDate(
        today.getDate() - index
      );

      days.push({

        key: getLocalDateKey(date),

        date: date.toLocaleDateString(
          "uk-UA",
          {
            day: "2-digit",
            month: "2-digit",
          }
        ),

        fullDate: date.toLocaleDateString(
          "uk-UA",
          {
            day: "numeric",
            month: "long",
            year: "numeric",
          }
        ),

        count: 0,

      });

    }


    const daysMap = new Map(

      days.map((day) => [
        day.key,
        day,
      ])

    );


    listings.forEach((listing) => {

      const date = getListingDate(
        listing.createdAt
      );

      if (!date) {
        return;
      }

      const day = daysMap.get(
        getLocalDateKey(date)
      );

      if (day) {
        day.count += 1;
      }

    });


    return days;

  }, [listings, period, todayKey]);


  // ======================================
  // ОСНОВНІ ПОКАЗНИКИ
  // ======================================

  const summaryCards = [

    {
        title: "Оголошень",
        value: statistics.total,
        description: "Усього наявних",
        Icon: Files,
        color: "text-accent",
        background: "bg-accent-soft",
    },

    {
        title: "Активні",
        value: statistics.approved,
        description: `На перевірці: ${formatNumber(statistics.pending)}`,
        Icon: CheckCircle2,
        color: "text-success",
        background: "bg-success-soft",
    },

    {
        title: "Переглядів",
        value: statistics.totalViews,
        description: `${formatNumber(statistics.viewedListings)} оголошень з переглядами`,
        Icon: Eye,
        color: "text-accent",
        background: "bg-accent-soft",
    },

    {
        title: "Середні перегляди",
        value: statistics.averageViews,
        description: "На одне оголошення",
        Icon: BarChart3,
        color: "text-violet-600 dark:text-violet-400",
        background: "bg-violet-50 dark:bg-violet-400/10",
    },

];


  const showBoot =
    canCollectBoots &&
    !hasFound("l8q3v6n2k7");


  // ======================================
  // НАЛАШТУВАННЯ МОДАЛЬНИХ ВІКОН
  // ======================================

  const expandedChartConfig = {

    types: {
      title: "Типи оголошень",
      description: "Детальний розподіл оголошень за типами.",
    },

    statuses: {
      title: "Статуси оголошень",
      description: "Поточний стан ваших оголошень.",
    },

    publications: {
      title: "Динаміка створення оголошень",
      description: `Кількість наявних оголошень, створених за останні ${period} днів.`,
    },

    popular: {
      title: "Популярні оголошення",
      description: "До 20 оголошень із найбільшою кількістю переглядів.",
    },

  };


  return (

    <section className="min-w-0 space-y-3 rounded-2xl border border-border bg-surface p-3 shadow-card sm:space-y-4 sm:p-5">


      {/* ============================== */}
      {/* ЗАГОЛОВОК */}
      {/* ============================== */}

      <div className="flex items-start justify-between gap-3">

        <div className="flex min-w-0 items-center gap-3">

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">

            <ChartNoAxesCombined
              size={20}
              strokeWidth={1.8}
            />

          </div>

          <div className="min-w-0">

            <h2 className="text-base font-semibold text-primary sm:text-lg">

              Статистика оголошень

            </h2>

            <p className="mt-0.5 text-xs text-tertiary">

              Аналітика ваших оголошень

            </p>

          </div>

        </div>


        <button
          type="button"
          onClick={onClose}
          title="Закрити статистику"
          aria-label="Закрити статистику"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-tertiary transition hover:bg-hover hover:text-primary"
        >

          <X
            size={17}
            strokeWidth={1.8}
          />

        </button>

      </div>


      {/* ============================== */}
      {/* ОСНОВНІ ПОКАЗНИКИ */}
      {/* ============================== */}

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">

        {summaryCards.map((item) => (

          <StatisticCard
            key={item.title}
            {...item}
          />

        ))}

      </div>


      {/* ============================== */}
      {/* ГРАФІКИ */}
      {/* ============================== */}

      <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">


        {/* Типи оголошень */}

        <ChartCard
          title="Типи оголошень"
          description="Розподіл за категоріями"
          Icon={PieChartIcon}
          onExpand={() =>
            setExpandedChart("types")
          }
        >

          <DonutChart
            data={statistics.typeData}
            total={statistics.total}

            showBoot={showBoot}
            claimingBootId={claimingBootId}
            onClaimBoot={() =>
              claimItem("l8q3v6n2k7")
            }
          />

        </ChartCard>


        {/* Статуси */}

        <ChartCard
          title="Статуси оголошень"
          description="Поточний стан публікацій"
          Icon={CheckCircle2}
          onExpand={() =>
            setExpandedChart("statuses")
          }
        >

          <DonutChart
            data={statistics.statusData}
            total={statistics.total}
          />

        </ChartCard>


        {/* Динаміка публікацій */}

        <ChartCard
          title="Публікації"
          description="Динаміка створення оголошень"
          Icon={CalendarDays}
          onExpand={() =>
            setExpandedChart("publications")
          }
        >

          <PublicationChart
            data={publicationData}
            period={period}
            onPeriodChange={setPeriod}
          />

        </ChartCard>


        {/* Популярні оголошення */}

        <ChartCard
          title="Популярні оголошення"
          description="Топ-5 за переглядами"
          Icon={Trophy}
          onExpand={() =>
            setExpandedChart("popular")
          }
        >

          <PopularListings
            listings={statistics.rankedListings}
          />

        </ChartCard>

      </div>


      {/* ============================== */}
      {/* КОРОТКИЙ ПІДСУМОК */}
      {/* ============================== */}

      {statistics.total > 0 && (

        <div className="flex items-start gap-2.5 rounded-xl border border-accent-border bg-accent-soft/40 p-3">

          <TrendingUp
            size={17}
            strokeWidth={1.8}
            className="mt-0.5 shrink-0 text-accent"
          />

          <div className="min-w-0">

            <p className="text-xs font-medium text-secondary">

              Короткий підсумок

            </p>

            <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-xs leading-5 text-tertiary">

              <span>

                Активних:{" "}

                <span className="font-medium text-success">

                  {getPercent(
                    statistics.approved,
                    statistics.total
                  )}%

                </span>

              </span>

              <span>

                З переглядами:{" "}

                <span className="font-medium text-accent">

                  {getPercent(
                    statistics.viewedListings,
                    statistics.total
                  )}%

                </span>

              </span>

              {statistics.expired > 0 && (

                <span>

                  Завершених:{" "}

                  <span className="font-medium text-secondary">

                    {statistics.expired}

                  </span>

                </span>

              )}

              {statistics.cancelled > 0 && (

                <span>

                  Відхилених:{" "}

                  <span className="font-medium text-danger">

                    {statistics.cancelled}

                  </span>

                </span>

              )}

            </div>

          </div>

        </div>

      )}


      {/* ============================== */}
      {/* МОДАЛЬНЕ ВІКНО */}
      {/* ============================== */}

      {expandedChart && (

        <ChartDetailsModal
          title={
            expandedChartConfig[expandedChart].title
          }
          description={
            expandedChartConfig[expandedChart].description
          }
          onClose={closeExpandedChart}
        >

          {expandedChart === "types" && (

            <>

              <DonutChart
                data={statistics.typeData}
                total={statistics.total}
                expanded={true}
                showLegend={false}
              />

              {statistics.typeData.length > 0 && (

                <BreakdownTable
                  data={statistics.typeData}
                />

              )}

            </>

          )}


          {expandedChart === "statuses" && (

            <>

              <DonutChart
                data={statistics.statusData}
                total={statistics.total}
                expanded={true}
                showLegend={false}
              />

              <BreakdownTable
                data={statistics.statusData}
              />

            </>

          )}


          {expandedChart === "publications" && (

            <>

              <PublicationChart
                data={publicationData}
                period={period}
                onPeriodChange={setPeriod}
                expanded={true}
              />

              <PublicationDetails
                data={publicationData}
              />

            </>

          )}


          {expandedChart === "popular" && (

            <PopularListings
              listings={statistics.rankedListings}
              expanded={true}
            />

          )}

        </ChartDetailsModal>

      )}

    </section>

  );
};

export default UserListingsStatistics;