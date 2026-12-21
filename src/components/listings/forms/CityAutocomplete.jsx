import {
    useEffect,
    useRef,
    useState,
} from "react";

export const RAKHIV_DISTRICT_PLACES = [
    {
        id: "rakhiv",
        name: "Рахів",
        type: "місто",
        community: "Рахівська",
    },
    {
        id: "bilyn",
        name: "Білин",
        type: "село",
        community: "Рахівська",
    },
    {
        id: "dilove",
        name: "Ділове",
        type: "село",
        community: "Рахівська",
    },
    {
        id: "kostylivka",
        name: "Костилівка",
        type: "село",
        community: "Рахівська",
    },

    {
        id: "bohdan",
        name: "Богдан",
        type: "село",
        community: "Богданська",
    },
    {
        id: "breboia",
        name: "Бребоя",
        type: "село",
        community: "Богданська",
    },
    {
        id: "vydrychka",
        name: "Видричка",
        type: "село",
        community: "Богданська",
    },
    {
        id: "hoverla",
        name: "Говерла",
        type: "село",
        community: "Богданська",
    },
    {
        id: "luhy",
        name: "Луги",
        type: "село",
        community: "Богданська",
    },
    {
        id: "roztoky",
        name: "Розтоки",
        type: "село",
        community: "Богданська",
    },

    {
        id: "velykyi-bychkiv",
        name: "Великий Бичків",
        type: "селище",
        community: "Великобичківська",
    },
    {
        id: "verkhnie-vodiane",
        name: "Верхнє Водяне",
        type: "село",
        community: "Великобичківська",
    },
    {
        id: "vodytsia",
        name: "Водиця",
        type: "село",
        community: "Великобичківська",
    },
    {
        id: "kobyletska-poliana",
        name: "Кобилецька Поляна",
        type: "селище",
        community: "Великобичківська",
    },
    {
        id: "kosivska-poliana",
        name: "Косівська Поляна",
        type: "село",
        community: "Великобичківська",
    },
    {
        id: "luh",
        name: "Луг",
        type: "село",
        community: "Великобичківська",
    },
    {
        id: "plaiuts",
        name: "Плаюць",
        type: "село",
        community: "Великобичківська",
    },
    {
        id: "rosishka",
        name: "Росішка",
        type: "село",
        community: "Великобичківська",
    },
    {
        id: "strymba",
        name: "Стримба",
        type: "село",
        community: "Великобичківська",
    },

    {
        id: "yasinia",
        name: "Ясіня",
        type: "селище",
        community: "Ясінянська",
    },
    {
        id: "kvasy",
        name: "Кваси",
        type: "село",
        community: "Ясінянська",
    },
    {
        id: "lazeshchyna",
        name: "Лазещина",
        type: "село",
        community: "Ясінянська",
    },
    {
        id: "stebnyi",
        name: "Стебний",
        type: "село",
        community: "Ясінянська",
    },
    {
        id: "sitnyi",
        name: "Сітний",
        type: "село",
        community: "Ясінянська",
    },
    {
        id: "trostianets",
        name: "Тростянець",
        type: "село",
        community: "Ясінянська",
    },
    {
        id: "chorna-tysa",
        name: "Чорна Тиса",
        type: "село",
        community: "Ясінянська",
    },
    // Солотвинська громада
    {
        id: "solotvyno",
        name: "Солотвино",
        type: "селище",
        community: "Солотвинська",
    },
    {
        id: "nyzhnia-apsha",
        name: "Нижня Апша",
        type: "село",
        community: "Солотвинська",
    },
    {
        id: "bila-tserkva",
        name: "Біла Церква",
        type: "село",
        community: "Солотвинська",
    },
    {
        id: "hlybokyi-potik",
        name: "Глибокий Потік",
        type: "село",
        community: "Солотвинська",
    },
    {
        id: "dobrik",
        name: "Добрік",
        type: "село",
        community: "Солотвинська",
    },
    {
        id: "pechera",
        name: "Печера",
        type: "село",
        community: "Солотвинська",
    },
    {
        id: "podishor",
        name: "Подішор",
        type: "село",
        community: "Солотвинська",
    },
    {
        id: "serednie-vodiane",
        name: "Середнє Водяне",
        type: "село",
        community: "Солотвинська",
    },
    {
        id: "topchyno",
        name: "Топчино",
        type: "село",
        community: "Солотвинська",
    },

    // Тересвянська громада
    {
        id: "teresva",
        name: "Тересва",
        type: "селище",
        community: "Тересвянська",
    },
    {
        id: "hrushovo",
        name: "Грушово",
        type: "село",
        community: "Тересвянська",
    },
    {
        id: "kryva",
        name: "Крива",
        type: "село",
        community: "Тересвянська",
    },

    // Бедевлянська громада
    {
        id: "bedevlia",
        name: "Бедевля",
        type: "село",
        community: "Бедевлянська",
    },
    {
        id: "bilovartsi",
        name: "Біловарці",
        type: "село",
        community: "Бедевлянська",
    },
    {
        id: "hlynianyi",
        name: "Глиняний",
        type: "село",
        community: "Бедевлянська",
    },
    {
        id: "dibrivka",
        name: "Дібрівка",
        type: "село",
        community: "Бедевлянська",
    },
    {
        id: "runia",
        name: "Руня",
        type: "село",
        community: "Бедевлянська",
    },

    // Тячівська громада
    {
        id: "tiachiv",
        name: "Тячів",
        type: "місто",
        community: "Тячівська",
    },
    {
        id: "lazy",
        name: "Лази",
        type: "село",
        community: "Тячівська",
    },
    {
        id: "okruhla",
        name: "Округла",
        type: "село",
        community: "Тячівська",
    },
    {
        id: "ruske-pole",
        name: "Руське Поле",
        type: "село",
        community: "Тячівська",
    },
    {
        id: "tiachivka",
        name: "Тячівка",
        type: "село",
        community: "Тячівська",
    },
];

export default function CityAutocomplete({
    value,
    onChange,
    error,
}) {
    const [search, setSearch] = useState(
        value?.name || ""
    );

    const [cities, setCities] = useState([]);

    const [isOpen, setIsOpen] = useState(false);

    const wrapperRef = useRef(null);

    useEffect(() => {
        setSearch(value?.name || "");
    }, [value?.name]);

    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                wrapperRef.current &&
                !wrapperRef.current.contains(
                    event.target
                )
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener(
            "mousedown",
            handleOutsideClick
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleOutsideClick
            );
        };
    }, []);

    useEffect(() => {
        const normalizedSearch = search
            .trim()
            .toLocaleLowerCase("uk-UA");

        if (
            normalizedSearch.length < 2 ||
            search.trim() === value?.name
        ) {
            setCities([]);
            return;
        }

        const filteredCities =
            RAKHIV_DISTRICT_PLACES.filter(
                (place) =>
                    place.name
                        .toLocaleLowerCase("uk-UA")
                        .includes(normalizedSearch)
            );

        setCities(filteredCities);
        setIsOpen(true);
    }, [search, value?.name]);

    const handleInputChange = (event) => {
        const newValue = event.target.value;

        setSearch(newValue);
        setIsOpen(true);

        if (value) {
            onChange(null);
        }
    };

    const handleSelectCity = (city) => {
        const selectedCity = {
            id: city.id,
            name: city.name,
            type: city.type,
            community: city.community,
            district: "Рахівський район",
            region: "Закарпатська область",
        };

        setSearch(city.name);
        setCities([]);
        setIsOpen(false);

        onChange(selectedCity);
    };

    return (
        <div
            ref={wrapperRef}
            className="relative"
        >
            <label
                htmlFor="listing-city"
                className="mb-2 block text-sm font-semibold text-secondary"
            >
                Населений пункт{" "}
                <span className="text-danger">
                    *
                </span>
            </label>

            <div className="relative">
                <input
                    id="listing-city"
                    type="text"
                    value={search}
                    onChange={handleInputChange}
                    onFocus={() => {
                        if (cities.length > 0) {
                            setIsOpen(true);
                        }
                    }}
                    placeholder="Наприклад: Рахів, Білин, Ясіня"
                    autoComplete="off"
                    className={`w-full rounded-xl border bg-input px-4 py-3 text-sm text-primary outline-none transition placeholder:text-placeholder focus:ring-4 ${error
                        ? "border-danger/60 focus:border-danger focus:ring-danger/15"
                        : "border-border focus:border-accent focus:ring-accent/20"
                        }`}
                />
            </div>

            {error && (
                <p className="mt-1 text-sm text-danger">
                    {error}
                </p>
            )}

            <p className="mt-1.5 text-xs text-tertiary">
                Доступні населені пункти Рахівського
                району.
            </p>

            {search.trim().length > 0 &&
                search.trim().length < 2 && (
                    <p className="mt-1 text-xs text-tertiary">
                        Введіть ще щонайменше{" "}
                        {2 - search.trim().length}{" "}
                        символ.
                    </p>
                )}

            {isOpen &&
                search.trim().length >= 2 && (
                    <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-border bg-elevated p-2 shadow-elevated">
                        {cities.length > 0 ? (
                            cities.map((city) => (
                                <button
                                    key={city.id}
                                    type="button"
                                    onClick={() =>
                                        handleSelectCity(
                                            city
                                        )
                                    }
                                    className="block w-full rounded-xl px-3 py-3 text-left transition hover:bg-accent-soft"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <span className="block text-sm font-semibold text-primary">
                                                {
                                                    city.name
                                                }
                                            </span>

                                            <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-tertiary">
                                                <span>
                                                    {
                                                        city.community
                                                    }{" "}
                                                    громада
                                                </span>

                                                <span className="font-bold text-accent">
                                                    ·
                                                </span>

                                                <span>
                                                    Рахівський
                                                    район
                                                </span>
                                            </span>
                                        </div>

                                        <span className="shrink-0 rounded-lg bg-accent-soft px-2 py-1 text-[10px] font-bold text-accent dark:ring-1 dark:ring-inset dark:ring-accent/25">
                                            {city.type}
                                        </span>
                                    </div>
                                </button>
                            ))
                        ) : (
                            <div className="px-3 py-5 text-center">
                                <p className="text-sm font-medium text-secondary">
                                    Населений пункт не
                                    знайдено
                                </p>

                                <p className="mt-1 text-xs text-tertiary">
                                    Пошук доступний лише
                                    серед населених пунктів
                                    Рахівського району
                                </p>
                            </div>
                        )}
                    </div>
                )}
        </div>
    );
}