import {
    useEffect,
    useId,
    useRef,
    useState,
} from "react";

import { createPortal } from "react-dom";

import {
    X,
    PlayCircle,
    Clock3,
    ExternalLink,
    LoaderCircle,
    Maximize2,
} from "lucide-react";

const formatTimecode = (value) => {
    const total = Math.max(
        0,
        Math.floor(Number(value) || 0)
    );

    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;

    const pad = (number) =>
        String(number).padStart(2, "0");

    return hours
        ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
        : `${pad(minutes)}:${pad(seconds)}`;
};

export const getFacebookUrl = (value) => {
    try {
        const url = new URL(String(value || "").trim());

        if (url.protocol !== "https:") return null;

        const host = url.hostname.toLowerCase();

        if (
            host === "facebook.com" ||
            host.endsWith(".facebook.com") ||
            host === "fb.watch"
        ) {
            return url.toString();
        }
    } catch (error) {
        return null;
    }

    return null;
};

const getTimecodeUrl = (videoUrl, seconds) => {
    const url = new URL(videoUrl);

    url.searchParams.set(
        "t",
        String(Math.max(0, Math.floor(Number(seconds) || 0)))
    );

    return url.toString();
};
let facebookSdkPromise = null;
const loadFacebookSdk = () => {
    if (
        window.FB?.XFBML?.parse &&
        window.FB?.Event?.subscribe
    ) {
        return Promise.resolve(window.FB);
    }

    if (facebookSdkPromise) {
        return facebookSdkPromise;
    }

    facebookSdkPromise = new Promise((resolve, reject) => {
        let completed = false;

        const finish = (error = null) => {
            if (completed) return;

            if (error) {
                completed = true;
                reject(error);
                return;
            }

            if (
                window.FB?.XFBML?.parse &&
                window.FB?.Event?.subscribe
            ) {
                completed = true;
                resolve(window.FB);
            }
        };

        const previousInit = window.fbAsyncInit;

        window.fbAsyncInit = () => {
            try {
                if (typeof previousInit === "function") {
                    previousInit();
                } else {
                    window.FB.init({
                        xfbml: false,
                        version: "v27.0",
                    });
                }

                finish();
            } catch (error) {
                finish(error);
            }
        };

        const existingScript = document.querySelector(
            'script[src*="connect.facebook.net"][src*="/sdk.js"]'
        );

        if (existingScript) {
            existingScript.addEventListener(
                "load",
                () => finish(),
                { once: true }
            );

            existingScript.addEventListener(
                "error",
                () => finish(
                    new Error("Facebook SDK недоступний.")
                ),
                { once: true }
            );

            if (window.FB) {
                finish();
            }

            return;
        }

        const script = document.createElement("script");

        script.src =
            "https://connect.facebook.net/uk_UA/sdk.js";

        script.async = true;
        script.id = "facebook-jssdk";

        script.onload = () => {
            if (
                !window.FB?.XFBML?.parse ||
                !window.FB?.Event?.subscribe
            ) {
                finish(
                    new Error("Facebook SDK не ініціалізовано.")
                );
            } else {
                finish();
            }
        };

        script.onerror = () => {
            finish(
                new Error("Не вдалося завантажити Facebook SDK.")
            );
        };

        document.head.appendChild(script);
    });

    facebookSdkPromise = facebookSdkPromise.catch(
        (error) => {
            facebookSdkPromise = null;
            throw error;
        }
    );

    return facebookSdkPromise;
};


export default function FacebookVideo({
    video,
    listingId,
    standalone = false,
}) {
    const reactId = useId();

    const playerId = `rboard-video-${reactId.replace(
        /[^a-zA-Z0-9_-]/g,
        ""
    )}`;

    const stageRef = useRef(null);
    const playerShellRef = useRef(null);
    const embedRef = useRef(null);
    const playerRef = useRef(null);
    const pendingSeekRef = useRef(null);

    const [viewerOpen, setViewerOpen] = useState(false);
    const [playerWidth, setPlayerWidth] = useState(0);
    const [playerScale, setPlayerScale] = useState(1);
    const [playerStatus, setPlayerStatus] = useState("idle");
    const [activeTimecode, setActiveTimecode] = useState(null);
    const [rotation, setRotation] = useState("none");
    const videoUrl = getFacebookUrl(video?.url);

    const timecodes = Array.isArray(video?.timecodes)
        ? [...video.timecodes]
            .filter(
                (item) =>
                    Number.isFinite(Number(item.seconds)) &&
                    Number(item.seconds) >= 0
            )
            .sort((a, b) => a.seconds - b.seconds)
        : [];


    const rotationDegrees =
        rotation === "left"
            ? -90
            : rotation === "right"
                ? 90
                : 0;

    const isRotated =
        rotation === "left" || rotation === "right";
    // Скидання при переході на інше оголошення
    useEffect(() => {
        setViewerOpen(false);
        setPlayerWidth(0);
        setPlayerScale(1);
        setPlayerStatus("idle");
        setActiveTimecode(null);

        playerRef.current = null;
        pendingSeekRef.current = null;
    }, [listingId, videoUrl]);

    // Закриття переглядача клавішею Escape
    useEffect(() => {
        if (!viewerOpen) return;

        const handleEscape = (event) => {
            if (event.key !== "Escape") return;

            event.preventDefault();
            event.stopImmediatePropagation();

            playerRef.current?.pause?.();
            setViewerOpen(false);
            setPlayerWidth(0);
            setPlayerStatus("idle");
        };

        window.addEventListener(
            "keydown",
            handleEscape,
            true
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleEscape,
                true
            );
        };
    }, [viewerOpen]);

    // Визначаємо ширину Facebook-програвача
    // тільки після відкриття окремого переглядача
    useEffect(() => {
        if (!viewerOpen) return;

        const stage = stageRef.current;

        if (!stage) return;

        const width = Math.max(
            220,
            Math.min(
                760,
                Math.floor(stage.clientWidth - 32)
            )
        );

        setPlayerWidth(width);
        setPlayerScale(1);
    }, [viewerOpen]);

    // Facebook Embedded Video Player API
    useEffect(() => {
        if (
            !viewerOpen ||
            !videoUrl ||
            playerWidth <= 0
        ) {
            return;
        }

        let cancelled = false;
        let fbSdk = null;
        let readyTimeout = null;
        let playSubscription = null;

        playerRef.current = null;
        setPlayerStatus("loading");

        const applyPendingSeek = (player) => {
            const seconds = pendingSeekRef.current;

            if (seconds === null) return;

            try {
                player.seek(seconds);
                pendingSeekRef.current = null;
            } catch (error) {
                console.warn(
                    "Не вдалося перейти до таймкоду:",
                    error
                );
            }
        };

        const handleReady = (message) => {
            if (
                cancelled ||
                message.type !== "video" ||
                (message.id && message.id !== playerId)
            ) {
                return;
            }

            const player = message.instance;

            if (!player) return;

            playerRef.current = player;
            setPlayerStatus("ready");

            if (readyTimeout) {
                clearTimeout(readyTimeout);
            }

            if (typeof player.subscribe === "function") {
                playSubscription = player.subscribe(
                    "startedPlaying",
                    () => {
                        if (!cancelled) {
                            applyPendingSeek(player);
                        }
                    }
                );
            }

            // Можливо, користувач натиснув таймкод
            // ще до завантаження Facebook
            if (pendingSeekRef.current !== null) {
                try {
                    player.seek(pendingSeekRef.current);
                } catch (error) {
                    console.warn(
                        "Очікуємо готовності відео:",
                        error
                    );
                }

                try {
                    player.play();
                } catch (error) {
                    // Браузер може вимагати натискання Play
                }
            }
        };

        loadFacebookSdk()
            .then((fb) => {
                if (cancelled) return;

                fbSdk = fb;

                fb.Event.subscribe(
                    "xfbml.ready",
                    handleReady
                );

                readyTimeout = setTimeout(() => {
                    if (
                        !cancelled &&
                        !playerRef.current
                    ) {
                        setPlayerStatus("error");
                    }
                }, 15000);

                if (embedRef.current) {
                    fb.XFBML.parse(
                        embedRef.current.parentElement
                    );
                }
            })
            .catch((error) => {
                if (cancelled) return;

                console.error(
                    "Помилка Facebook SDK:",
                    error
                );

                setPlayerStatus("error");
            });

        return () => {
            cancelled = true;

            if (readyTimeout) {
                clearTimeout(readyTimeout);
            }

            if (fbSdk?.Event?.unsubscribe) {
                fbSdk.Event.unsubscribe(
                    "xfbml.ready",
                    handleReady
                );
            }

            if (
                typeof playSubscription === "function"
            ) {
                playSubscription();
            } else {
                playSubscription?.release?.();
            }

            playerRef.current = null;
        };
    }, [
        viewerOpen,
        videoUrl,
        playerWidth,
        playerId,
    ]);

    // Пропорційно вписуємо вже створений Facebook
    // iframe в область перегляду, не змінюючи
    // його власні пропорції
    useEffect(() => {
        if (
            !viewerOpen ||
            playerWidth <= 0
        ) {
            return;
        }

        const stage = stageRef.current;
        const shell = playerShellRef.current;

        if (!stage || !shell) return;

        let frame = null;
        let observedIframe = null;

        const resizeObserver =
            typeof ResizeObserver !== "undefined"
                ? new ResizeObserver(() => measure())
                : null;

        const measure = () => {
            if (frame !== null) {
                cancelAnimationFrame(frame);
            }

            frame = requestAnimationFrame(() => {
                const iframe = shell.querySelector("iframe");

                if (
                    iframe &&
                    iframe !== observedIframe
                ) {
                    observedIframe = iframe;
                    resizeObserver?.observe(iframe);
                }

                const contentWidth =
                    iframe?.offsetWidth ||
                    shell.offsetWidth ||
                    playerWidth;

                const contentHeight =
                    iframe?.offsetHeight ||
                    shell.offsetHeight ||
                    1;

                const availableWidth = Math.max(
                    1,
                    stage.clientWidth - 24
                );

                const availableHeight = Math.max(
                    1,
                    stage.clientHeight - 24
                );

                const fittedWidth = isRotated
                    ? contentHeight
                    : contentWidth;

                const fittedHeight = isRotated
                    ? contentWidth
                    : contentHeight;

                const scale = Math.min(
                    1,
                    availableWidth / fittedWidth,
                    availableHeight / fittedHeight
                );

                setPlayerScale((previous) =>
                    Math.abs(previous - scale) > 0.005
                        ? scale
                        : previous
                );
            });
        };

        const mutationObserver = new MutationObserver(
            measure
        );

        mutationObserver.observe(shell, {
            childList: true,
            subtree: true,
        });

        resizeObserver?.observe(stage);
        resizeObserver?.observe(shell);

        window.addEventListener("resize", measure);

        measure();

        return () => {
            if (frame !== null) {
                cancelAnimationFrame(frame);
            }

            mutationObserver.disconnect();
            resizeObserver?.disconnect();

            window.removeEventListener(
                "resize",
                measure
            );
        };
    }, [viewerOpen, playerWidth, isRotated]);

    const closeViewer = () => {
        try {
            playerRef.current?.pause?.();
        } catch (error) {
            console.warn(
                "Не вдалося призупинити відео:",
                error
            );
        }

        setViewerOpen(false);
        setPlayerWidth(0);
        setPlayerScale(1);
        setPlayerStatus("idle");
        setRotation("none");
        setActiveTimecode(null);
        playerRef.current = null;
        pendingSeekRef.current = null;
    };

    const openViewer = () => {
        setViewerOpen(true);
    };

    const handleTimecodeClick = (item) => {
        const seconds = Math.max(
            0,
            Math.floor(Number(item.seconds) || 0)
        );

        setActiveTimecode(seconds);
        pendingSeekRef.current = seconds;

        setRotation(
            item.rotation === "left" ||
                item.rotation === "right"
                ? item.rotation
                : "none"
        );

        // Перше натискання одразу відкриває
        // окремий переглядач
        if (!viewerOpen) {
            setViewerOpen(true);
            return;
        }

        if (playerStatus === "error") {
            window.open(
                getTimecodeUrl(videoUrl, seconds),
                "_blank",
                "noopener,noreferrer"
            );
            return;
        }

        const player = playerRef.current;

        if (!player) return;

        try {
            player.seek(seconds);
            pendingSeekRef.current = null;
        } catch (error) {
            console.warn(
                "Помилка перемотування:",
                error
            );
        }

        try {
            player.play();
        } catch (error) {
            // Може знадобитися ручне натискання Play
        }
    };

    const renderTimecode = (
        item,
        index,
        inViewer = false
    ) => {
        const seconds = Math.floor(
            Number(item.seconds)
        );

        const active = activeTimecode === seconds;

        return (
            <button
                key={`${seconds}-${index}`}
                type="button"
                onClick={() => handleTimecodeClick(item)}
                aria-pressed={active}
                title={
                    item.title ||
                    `Перейти до ${formatTimecode(seconds)}`
                }
                className={`inline-flex max-w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition ${inViewer ? "w-full" : ""
                    } ${active
                        ? "border-accent/50 bg-accent-soft text-accent dark:shadow-[0_0_10px_rgba(114,154,255,0.12)]"
                        : "border-border bg-surface text-secondary hover:border-accent-border hover:bg-accent-soft"
                    }
                    `}
            >
                <span
                    className={`shrink-0 rounded-md px-1.5 py-1 text-[11px] font-semibold tabular-nums 
${active
                            ? "bg-blue-100 text-blue-700 dark:bg-accent/20 dark:text-accent"
                            : "bg-hover text-secondary"
                        }
                        `}
                >
                    {formatTimecode(seconds)}
                </span>

                <span className="min-w-0 flex-1 truncate text-xs font-medium">
                    {item.title || `Фрагмент ${index + 1}`}
                </span>
            </button>
        );
    };

    if (!videoUrl) return null;

    return (
        <section
            className={
                standalone
                    ? "min-w-0"
                    : "mt-5 border-t border-border pt-5"
            }
        >
            {/* Звичайний вигляд у модалці оголошення */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-primary">
                    <PlayCircle
                        size={18}
                        strokeWidth={1.7}
                        className="text-accent"
                    />
                    Відеоогляд об'єкта
                </h3>

                <span className="rounded-full border border-border bg-muted px-2.5 py-1 text-[10px] font-medium text-tertiary">
                    Facebook
                </span>
            </div>

            {/* Тільки кнопка, без програвача */}
            <button
                type="button"
                onClick={openViewer}
                className="group mt-3 flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-muted px-4 py-4 text-left transition hover:border-accent-border hover:bg-accent-soft/60"
            >
                <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-accent transition group-hover:bg-blue-200 dark:bg-accent/15 dark:group-hover:bg-accent/25">
                        <PlayCircle size={24} />
                    </span>

                    <span className="min-w-0">
                        <span className="block text-sm font-semibold text-primary">
                            Переглянути відеоогляд
                        </span>

                        <span className="mt-1 block text-[11px] text-tertiary">
                            Відкрити окремий переглядач
                        </span>
                    </span>
                </span>

                <Maximize2
                    size={18}
                    className="shrink-0 text-tertiary transition group-hover:text-accent"
                />
            </button>

            {/* Таймкоди в модалці лише відкривають переглядач */}
            {timecodes.length > 0 && (
                <div className="mt-4">
                    <div className="mb-2 flex items-center gap-2">
                        <Clock3
                            size={15}
                            className="text-accent"
                        />

                        <span className="text-xs font-medium text-secondary">
                            Швидкий перехід
                        </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {timecodes.map((item, index) =>
                            renderTimecode(item, index)
                        )}
                    </div>
                </div>
            )}
            {/* Окремий повноекранний переглядач */}
            {viewerOpen &&
                createPortal(
                    <div
                        data-rboard-video-overlay="true"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Повноекранний відеоогляд"
                        onMouseDown={(event) =>
                            event.stopPropagation()
                        }
                        className="fixed inset-0 z-[9999] flex h-screen w-screen flex-col overflow-hidden bg-slate-950 p-3 text-white sm:p-4"
                    >
                        {/* Верхня панель */}
                        <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2">
                                <PlayCircle
                                    size={20}
                                    className="shrink-0 text-blue-400"
                                />

                                <div className="min-w-0">
                                    <h3 className="truncate text-sm font-semibold text-white">
                                        Відеоогляд нерухомості
                                    </h3>

                                    <p className="text-[11px] text-tertiary">
                                        Facebook Video
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={closeViewer}
                                aria-label="Закрити відео"
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* ПК: відео ліворуч, таймкоди праворуч */}
                        {/* Мобільний: відео зверху, таймкоди знизу */}
                        <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_auto] gap-3 lg:grid-cols-[minmax(0,1fr)_300px] lg:grid-rows-1">
                            {/* Область відео */}
                            <div
                                ref={stageRef}
                                className="relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-black"
                            >
                                {/* Facebook-програвач створюється тільки тут */}
                                {playerWidth > 0 && (
                                    <div
                                        ref={playerShellRef}
                                        className="shrink-0 transition-transform duration-300 ease-in-out"
                                        style={{
                                            width: playerWidth,
                                            transform: `rotate(${rotationDegrees}deg) scale(${playerScale})`,
                                            transformOrigin: "center center",
                                        }}
                                    >
                                        <div
                                            key={listingId}
                                            ref={embedRef}
                                            id={playerId}
                                            className="fb-video"
                                            data-href={videoUrl}
                                            data-width={playerWidth}
                                            data-show-text="false"
                                            data-allowfullscreen="true"
                                            data-autoplay="false"
                                        />
                                    </div>
                                )}

                                {playerStatus === "error" ? (
                                    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-slate-950 px-5 text-center">
                                        <PlayCircle
                                            size={32}
                                            className="text-tertiary"
                                        />

                                        <p className="text-sm font-medium text-white">
                                            Не вдалося відкрити відео
                                        </p>

                                        <p className="max-w-xs text-xs leading-5 text-tertiary">
                                            Facebook може обмежувати
                                            відтворення на інших сайтах.
                                        </p>

                                        <a
                                            href={videoUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-primary"
                                        >
                                            Відкрити у Facebook
                                            <ExternalLink size={14} />
                                        </a>
                                    </div>
                                ) : playerStatus !== "ready" && (
                                    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/90">
                                        <LoaderCircle
                                            size={26}
                                            className="animate-spin text-blue-400"
                                        />

                                        <span className="text-xs text-tertiary">
                                            Завантаження відео...
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Панель таймкодів */}
                            <aside className="flex max-h-[34vh] min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-surface text-primary lg:max-h-none">
                                <div className="shrink-0 border-b border-border px-4 py-3">
                                    <div className="flex items-center gap-2">
                                        <Clock3
                                            size={17}
                                            className="text-accent"
                                        />

                                        <h4 className="text-sm font-semibold text-primary">
                                            Таймкоди відео
                                        </h4>
                                    </div>

                                    <p className="mt-1 text-[11px] text-tertiary">
                                        Натисніть, щоб перейти до фрагмента
                                    </p>
                                </div>

                                <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
                                    {timecodes.length > 0 ? (
                                        timecodes.map((item, index) =>
                                            renderTimecode(
                                                item,
                                                index,
                                                true
                                            )
                                        )
                                    ) : (
                                        <p className="py-4 text-center text-xs text-tertiary">
                                            Таймкоди не додані
                                        </p>
                                    )}
                                </div>

                                <div className="shrink-0 border-t border-border p-3">
                                    <a
                                        href={videoUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2.5 text-xs font-medium text-accent transition hover:border-accent-border hover:bg-accent-soft"
                                    >
                                        Відкрити у Facebook
                                        <ExternalLink size={14} />
                                    </a>
                                </div>
                            </aside>
                        </div>
                    </div>,
                    document.body
                )}
        </section>
    );
}
