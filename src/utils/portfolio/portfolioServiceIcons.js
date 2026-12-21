import {
    Monitor,
    Smartphone,
    CodeXml,
    Globe,
    Laptop,
    Database,
    Cloud,
    Server,
    Wifi,
    ShieldCheck,
    Bot,
    Settings,

    Palette,
    PenTool,
    Brush,
    Image,
    Camera,
    Layers,
    LayoutTemplate,
    Sparkles,

    BriefcaseBusiness,
    ShoppingCart,
    Store,
    TrendingUp,
    Megaphone,
    Headset,
    Search,
    Handshake,
    Package,
    Mail,

    Wrench,
    Hammer,
    House,
    Car,
    Truck,
    MapPin,
    Scissors,
    Heart,
    GraduationCap,
    BookOpen,
    Utensils,
    Coffee,
    CalendarDays,
    Clock,
} from "lucide-react";

export const SERVICE_ICON_GROUPS = [
    {
        label: "Технології",
        icons: [
            { value: "monitor", label: "Комп'ютер", Icon: Monitor },
            { value: "smartphone", label: "Смартфон", Icon: Smartphone },
            { value: "code", label: "Програмування", Icon: CodeXml },
            { value: "globe", label: "Вебсайт", Icon: Globe },
            { value: "laptop", label: "Ноутбук", Icon: Laptop },
            { value: "database", label: "База даних", Icon: Database },
            { value: "cloud", label: "Хмарні сервіси", Icon: Cloud },
            { value: "server", label: "Сервер", Icon: Server },
            { value: "wifi", label: "Інтернет", Icon: Wifi },
            { value: "shield", label: "Безпека", Icon: ShieldCheck },
            { value: "bot", label: "Автоматизація", Icon: Bot },
            { value: "settings", label: "Налаштування", Icon: Settings },
        ],
    },

    {
        label: "Дизайн та творчість",
        icons: [
            { value: "palette", label: "Дизайн", Icon: Palette },
            { value: "pen", label: "Графіка", Icon: PenTool },
            { value: "brush", label: "Малювання", Icon: Brush },
            { value: "image", label: "Зображення", Icon: Image },
            { value: "camera", label: "Фотографія", Icon: Camera },
            { value: "layers", label: "Шари", Icon: Layers },
            { value: "layout", label: "Макети", Icon: LayoutTemplate },
            { value: "sparkles", label: "Креативність", Icon: Sparkles },
        ],
    },

    {
        label: "Бізнес та маркетинг",
        icons: [
            { value: "briefcase", label: "Бізнес", Icon: BriefcaseBusiness },
            { value: "cart", label: "Покупки", Icon: ShoppingCart },
            { value: "store", label: "Магазин", Icon: Store },
            { value: "growth", label: "Розвиток", Icon: TrendingUp },
            { value: "marketing", label: "Реклама", Icon: Megaphone },
            { value: "support", label: "Підтримка", Icon: Headset },
            { value: "search", label: "Пошук та SEO", Icon: Search },
            { value: "handshake", label: "Співпраця", Icon: Handshake },
            { value: "package", label: "Товари", Icon: Package },
            { value: "mail", label: "Розсилки", Icon: Mail },
        ],
    },

    {
        label: "Загальні послуги",
        icons: [
            { value: "wrench", label: "Ремонт", Icon: Wrench },
            { value: "hammer", label: "Будівництво", Icon: Hammer },
            { value: "house", label: "Нерухомість", Icon: House },
            { value: "car", label: "Автомобілі", Icon: Car },
            { value: "truck", label: "Доставка", Icon: Truck },
            { value: "location", label: "Локація", Icon: MapPin },
            { value: "scissors", label: "Краса", Icon: Scissors },
            { value: "heart", label: "Турбота", Icon: Heart },
            { value: "education", label: "Навчання", Icon: GraduationCap },
            { value: "book", label: "Знання", Icon: BookOpen },
            { value: "food", label: "Харчування", Icon: Utensils },
            { value: "coffee", label: "Кав'ярня", Icon: Coffee },
            { value: "calendar", label: "Події", Icon: CalendarDays },
            { value: "clock", label: "Час", Icon: Clock },
        ],
    },
];

export const SERVICE_ICONS = SERVICE_ICON_GROUPS.flatMap(
    (group) => group.icons
);

export const getServiceIconOption = (value) =>
    SERVICE_ICONS.find(
        (item) => item.value === value
    ) || null;

export const getServiceIcon = (value) =>
    getServiceIconOption(value)?.Icon || null;