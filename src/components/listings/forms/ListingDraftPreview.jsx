import {
    useId,
    useState,
    useRef,
    useLayoutEffect,
} from "react";

import {
    Eye,
    Image,
} from "lucide-react";

import ListingCard from "../cards/ListingCard";
import ListingDetailsModal from "../details/ListingDetailsModal";


const PREVIEW_ITEMS = [
    {
        key: "card",
        title: "Картка оголошення",
        description: "На головній сторінці",
    },
    {
        key: "details",
        title: "Деталі оголошення",
        description: "Після відкриття",
    },
];


// =========================================
// МІНІАТЮРИ
// =========================================

const PreviewThumbnail = ({ details = false }) => (

    <span
        aria-hidden="true"
        className="relative flex h-20 w-28 max-w-full shrink-0 flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-card"
    >

        {details ? (

            <>

                <span className="space-y-1.5 border-b border-border bg-accent-soft p-2">

                    <span className="block h-2 w-7 rounded-full bg-accent/40" />

                    <span className="block h-1.5 w-4/5 rounded-full bg-primary/40" />

                </span>

                <span className="flex flex-1 gap-1.5 p-1.5">

                    <span className="flex flex-[2] flex-col gap-1">

                        <span className="h-1 rounded-full bg-tertiary/40" />

                        <span className="h-1 w-4/5 rounded-full bg-tertiary/30" />

                        <span className="flex flex-1 items-center justify-center rounded bg-muted text-accent">

                            <Image size={12} />

                        </span>

                    </span>

                    <span className="flex flex-1 flex-col gap-1 rounded bg-muted p-1">

                        <span className="h-2.5 w-2.5 rounded-full bg-accent/30" />

                        <span className="h-1 rounded-full bg-tertiary/40" />

                        <span className="mt-auto h-2 rounded bg-brand" />

                    </span>

                </span>

            </>

        ) : (

            <>

                <span className="absolute right-0 top-0 h-8 w-8 rounded-bl-full bg-accent-soft" />

                <span className="relative flex h-full flex-col gap-1.5 p-2">

                    <span className="h-2 w-8 rounded-full bg-accent/30" />

                    <span className="h-1.5 w-4/5 rounded-full bg-primary/40" />

                    <span className="h-1 w-full rounded-full bg-tertiary/40" />

                    <span className="h-1 w-3/4 rounded-full bg-tertiary/30" />

                    <span className="mt-auto border-t border-border pt-1.5">

                        <span className="block h-1.5 w-9 rounded-full bg-accent/60" />

                    </span>

                </span>

            </>

        )}

    </span>

);


// =========================================
// АДАПТИВНЕ МАСШТАБУВАННЯ
// =========================================

const ScaledPreview = ({
    children,
    width = 512,
}) => {

    const containerRef = useRef(null);
    const contentRef = useRef(null);

    const [size, setSize] = useState({
        scale: 1,
        height: 0,
    });


    useLayoutEffect(() => {

        const container = containerRef.current;
        const content = contentRef.current;

        if (!container || !content) return;


        const updateScale = () => {

            const availableWidth =
                container.clientWidth;

            const availableHeight =
                window.innerHeight * 0.8;

            const contentWidth =
                content.offsetWidth;

            const contentHeight =
                content.offsetHeight;

            if (
                !availableWidth ||
                !contentWidth ||
                !contentHeight
            ) {
                return;
            }

            const scale = Math.min(
                1,
                availableWidth / contentWidth,
                availableHeight / contentHeight
            );

            const height = Math.ceil(
                contentHeight * scale
            );

            setSize((previous) => {

                if (
                    previous.scale === scale &&
                    previous.height === height
                ) {
                    return previous;
                }

                return {
                    scale,
                    height,
                };

            });

        };


        updateScale();


        const observer = new ResizeObserver(
            updateScale
        );

        observer.observe(container);
        observer.observe(content);

        window.addEventListener(
            "resize",
            updateScale
        );


        return () => {

            observer.disconnect();

            window.removeEventListener(
                "resize",
                updateScale
            );

        };

    }, [width]);


    return (

        <div
            ref={containerRef}
            className="relative mt-3 w-full min-w-0 overflow-hidden"
            style={{
                height: size.height,
            }}
        >

            <div
                ref={contentRef}
                inert={true}
                className="absolute left-1/2 top-0 max-w-none p-1"
                style={{
                    width: `min(${width}px, calc(100vw - 32px))`,
                    transform: `translateX(-50%) scale(${size.scale})`,
                    transformOrigin: "top center",
                }}
            >

                {children}

            </div>

        </div>

    );

};


// =========================================
// ПОПЕРЕДНІЙ ПЕРЕГЛЯД
// =========================================

export default function ListingDraftPreview({
    form,
    images = [],
    isAuthenticated = false,
    hidePhone = false,
    userProfile = null,
}) {

    const previewId = useId();

    const [activePreview, setActivePreview] =
        useState(null);

    const [pinned, setPinned] =
        useState(false);

    const [createdAt] =
        useState(() => new Date());


    // Дані оголошення

    const listing = {

        title:
            form.title.trim() ||
            "Назва вашого оголошення",

        description:
            form.comment.trim(),

        category:
            form.type || "Інше",

        location:
            [
                form.city?.name,
                form.street.trim(),
            ]
                .filter(Boolean)
                .join(", "),

        city:
            form.city?.name || "",

        street:
            form.street.trim(),

        authorName:
            form.authorName.trim() ||
            "Автор оголошення",

        contact:
            form.contact.trim(),

        contactOriginal:
            form.contact.trim(),

        hidePhone:
            isAuthenticated && hidePhone,

        author: {
            isAuthenticated,
        },

        additionalContacts:
            isAuthenticated
                ? form.additionalContacts
                : {},

        additionalLinks:
            isAuthenticated
                ? form.additionalLinks
                : [],

        images: isAuthenticated
            ? images
                .filter((image) => image.previewUrl)
                .map((image) => ({
                    imageUrl: image.previewUrl,
                }))
            : [],

        createdAt,

        views: 0,
    };


    // Закриття перегляду

    const closePreview = () => {

        setActivePreview(null);
        setPinned(false);

    };


    // Наведення на ПК

    const handleHover = (event, key) => {

        if (
            event.pointerType !== "mouse" ||
            pinned
        ) {
            return;
        }

        setActivePreview(key);

    };


    // Натискання на мініатюру

    const handleClick = (key) => {

        if (pinned && activePreview === key) {

            closePreview();

            return;

        }

        setActivePreview(key);
        setPinned(true);

    };


    return (

        <section
            onPointerLeave={() => {

                if (!pinned) {
                    setActivePreview(null);
                }

            }}
            onKeyDown={(event) => {

                if (event.key === "Escape") {
                    closePreview();
                }

            }}
            className="min-w-0"
        >

            {/* Панель мініатюр */}

            <div className="rounded-2xl border border-border bg-muted p-3 sm:p-5">

                {/* Заголовок */}

                <div className="flex items-center gap-2.5 sm:gap-3">

                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent sm:h-10 sm:w-10 sm:rounded-xl">

                        <Eye
                            size={19}
                            strokeWidth={1.8}
                        />

                    </div>

                    <div className="min-w-0">

                        <h3 className="text-sm font-bold text-primary sm:text-base">

                            Попередній перегляд

                        </h3>

                        <p className="mt-0.5 hidden text-xs text-tertiary sm:block">

                            Так виглядатиме ваше оголошення на RBoard.

                        </p>

                    </div>

                </div>


                {/* Мініатюри */}

                <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-4 sm:gap-3">

                    {PREVIEW_ITEMS.map((item) => (

                        <button
                            key={item.key}
                            type="button"
                            onPointerEnter={(event) =>
                                handleHover(event, item.key)
                            }
                            onClick={() =>
                                handleClick(item.key)
                            }
                            aria-label={item.title}
                            aria-expanded={
                                activePreview === item.key
                            }
                            aria-controls={
                                activePreview === item.key
                                    ? previewId
                                    : undefined
                            }
                            title={item.title}
                            className={`flex min-w-0 flex-col items-center justify-center gap-3 rounded-xl border p-2 text-center transition sm:flex-row sm:justify-start sm:p-3 sm:text-left ${
                                activePreview === item.key
                                    ? "border-accent bg-accent-soft ring-1 ring-accent/20"
                                    : "border-border bg-surface hover:border-accent-border"
                            }`}
                        >

                            <PreviewThumbnail
                                details={item.key === "details"}
                            />

                            {/* Підписи тільки на ПК */}

                            <span className="hidden min-w-0 sm:block">

                                <span className="block text-sm font-bold text-primary">

                                    {item.title}

                                </span>

                                <span className="mt-1 block text-[11px] leading-4 text-tertiary">

                                    {item.description}

                                </span>

                            </span>

                        </button>

                    ))}

                </div>

            </div>


            {/* Перегляд без додаткових контейнерів */}

            {activePreview && (

                <div id={previewId}>

                    <ScaledPreview
                        width={
                            activePreview === "card"
                                ? 512
                                : 896
                        }
                    >

                        {activePreview === "card" ? (

                            <ListingCard
                                listing={listing}
                                preview
                            />

                        ) : (

                            <ListingDetailsModal
                                listing={listing}
                                preview
                                previewProfile={userProfile}
                            />

                        )}

                    </ScaledPreview>

                </div>

            )}

        </section>

    );

}