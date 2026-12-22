export const SERVICE_LIMITS = {
    maxItems: 12,
    title: 50,
    name: 80,
    description: 250,
};

export const SERVICE_LAYOUTS = [
    {
        value: "list",
        label: "Список",
    },
    {
        value: "cards",
        label: "Картки",
    },
    {
        value: "icons",
        label: "Іконки",
    },
];

export const createPortfolioServices = () => ({
    title: "Послуги",
    layout: "cards",
    defaultIconColor: "accent",
    items: [],
});

export const createPortfolioService = (
    iconColor = "accent"
) => ({
    id: crypto.randomUUID(),
    name: "",
    description: "",
    icon: "",
    iconColor,
    visible: true,
});