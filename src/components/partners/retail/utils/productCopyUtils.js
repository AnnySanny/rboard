import Swal from "sweetalert2";

export const PRODUCT_COPY_FIELDS = [
    { key: "title", label: "Назва товару" },
    { key: "city", label: "Населений пункт" },
    { key: "category", label: "Категорія товару" },
    { key: "description", label: "Опис товару" },
    { key: "condition", label: "Стан товару" },
    { key: "price", label: "Роздрібна ціна та знижка" },
    { key: "wholesale", label: "Оптова ціна" },
    { key: "attributes", label: "Характеристики" },
    { key: "delivery", label: "Способи доставки" },
    { key: "orderUrl", label: "Посилання для замовлення" },
];

const DEFAULT_FIELDS = [
    "city",
    "category",
    "attributes",
    "delivery",
    "orderUrl",
];

export const PRODUCT_COPY_EVENT =
    "rboard:product-copy-settings";

const getStorageKey = (uid) =>
    `rboard:product-copy-fields:${uid}`;

// Отримання запам'ятованого вибору

export const getSavedCopyFields = (uid) => {
    if (!uid) return null;

    try {
        const saved = JSON.parse(
            localStorage.getItem(getStorageKey(uid))
        );

        if (!Array.isArray(saved)) return null;

        const fields = PRODUCT_COPY_FIELDS
            .map((item) => item.key)
            .filter((key) => saved.includes(key));

        return fields.length > 0 ? fields : null;

    } catch {
        return null;
    }
};

// Збереження або видалення вибору

export const saveCopyFields = (uid, fields, remember) => {
    if (!uid) return false;

    try {
        if (remember && fields.length > 0) {
            localStorage.setItem(
                getStorageKey(uid),
                JSON.stringify(fields)
            );
        } else {
            localStorage.removeItem(
                getStorageKey(uid)
            );
        }

        window.dispatchEvent(
            new Event(PRODUCT_COPY_EVENT)
        );

        return true;

    } catch {
        return false;
    }
};

// Формування даних нового товару

export const buildProductCopy = (listing, fields) => {
    const product = listing.product || {};
    const selected = new Set(fields);

    const copied = {
        product: {},
    };

    if (selected.has("title")) {
        copied.title = listing.title || "";
    }

    if (selected.has("city")) {
        copied.city = typeof listing.city === "string"
            ? { name: listing.city }
            : listing.city
                ? { ...listing.city }
                : null;
    }

    if (selected.has("description")) {
        copied.comment =
            listing.comment ||
            listing.description ||
            "";
    }

    if (selected.has("category")) {
        copied.product.categoryId =
            product.categoryId || null;

        copied.product.categoryName =
            product.categoryName || "";
    }

    if (selected.has("condition")) {
        copied.product.condition =
            product.condition || null;
    }

    if (selected.has("price")) {
        copied.product.retailPriceCents =
            product.retailPriceCents ?? null;

        copied.product.discountPercent =
            product.discountPercent || 0;
    }

    if (selected.has("wholesale")) {
        copied.product.wholesalePriceCents =
            product.wholesalePriceCents ?? null;
    }

    if (selected.has("attributes")) {
        copied.product.attributes =
            Array.isArray(product.attributes)
                ? product.attributes
                    .filter(
                        (item) =>
                            typeof item?.name === "string" &&
                            typeof item?.value === "string"
                    )
                    .slice(0, 10)
                    .map((item) => ({
                        name: item.name,
                        value: item.value,
                    }))
                : [];
    }

    if (selected.has("delivery")) {
        copied.product.delivery = {
            pickup: product.delivery?.pickup === true,
            localDelivery: product.delivery?.localDelivery === true,
            ukraineDelivery: product.delivery?.ukraineDelivery === true,
            novaPoshta: product.delivery?.novaPoshta === true,
            ukrposhta: product.delivery?.ukrposhta === true,
        };
    }

    if (selected.has("orderUrl")) {
        copied.product.orderUrl =
            product.orderUrl || null;
    }

    return copied;
};

// Модальне вікно вибору даних

export const showProductCopyModal = async ({
    savedFields = null,
    settingsMode = false,
} = {}) => {
    const selected = savedFields || DEFAULT_FIELDS;

    const result = await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
        title: settingsMode
            ? "Налаштування копіювання"
            : "Копіювати дані товару",

        html: `
            <div class="text-left">

                <p class="mb-4 text-sm leading-6 text-tertiary">
                    ${
                        settingsMode
                            ? "Змініть поля для швидкого копіювання товарів."
                            : "Оберіть інформацію, яку потрібно перенести у форму створення нового товару."
                    }
                </p>

                <div class="mb-3 flex items-center justify-between gap-2">

                    <span
                        id="productCopyCount"
                        class="text-xs font-medium text-tertiary"
                    ></span>

                    <button
                        id="productCopySelectAll"
                        type="button"
                        class="text-xs font-semibold text-accent hover:text-accent"
                    >
                        Обрати всі
                    </button>

                </div>

                <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">

                    ${PRODUCT_COPY_FIELDS.map(({ key, label }) => `
                        <label class="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-muted px-3 py-3 transition hover:border-accent-border hover:bg-accent-soft">

                            <input
                                type="checkbox"
                                name="productCopyField"
                                value="${key}"
                                ${selected.includes(key) ? "checked" : ""}
                                class="h-4 w-4 shrink-0 accent-brand"
                            />

                            <span class="text-xs font-medium text-secondary sm:text-sm">
                                ${label}
                            </span>

                        </label>
                    `).join("")}

                </div>

                <div class="mt-5 border-t border-border pt-4">

                    <label class="flex cursor-pointer items-start gap-3">

                        <input
                            id="productCopyRemember"
                            type="checkbox"
                            ${savedFields || settingsMode ? "checked" : ""}
                            class="mt-0.5 h-4 w-4 shrink-0 accent-brand"
                        />

                        <span>
                            <span class="block text-sm font-semibold text-primary">
                                Запам'ятати вибір
                            </span>

                            <span class="mt-1 block text-xs leading-5 text-tertiary">
                                Наступного разу вибрані поля копіюватимуться автоматично.
                            </span>
                        </span>

                    </label>

                </div>

            </div>
        `,

        width: 560,

        showCancelButton: true,

        confirmButtonText: settingsMode
            ? "Зберегти вибір"
            : "Копіювати та створити",

        cancelButtonText: "Скасувати",

        buttonsStyling: false,
        focusConfirm: false,

        customClass: {
            popup: "rounded-3xl border border-border shadow-elevated",
            title: "text-xl font-black text-primary",
            htmlContainer: "text-sm",
            actions: "gap-2",
            confirmButton: "rounded-xl bg-brand px-5 py-3 text-sm font-bold text-on-brand transition hover:bg-brand-hover",
            cancelButton: "rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-secondary transition hover:bg-hover",
        },

        didOpen: () => {
            const container = Swal.getHtmlContainer();

            const inputs = Array.from(
                container.querySelectorAll(
                    'input[name="productCopyField"]'
                )
            );

            const selectAll = container.querySelector(
                "#productCopySelectAll"
            );

            const count = container.querySelector(
                "#productCopyCount"
            );

            const updateSelection = () => {
                const selectedCount = inputs.filter(
                    (input) => input.checked
                ).length;

                count.textContent =
                    `Обрано: ${selectedCount} із ${inputs.length}`;

                selectAll.textContent =
                    selectedCount === inputs.length
                        ? "Зняти вибір"
                        : "Обрати всі";
            };

            inputs.forEach((input) => {
                input.addEventListener(
                    "change",
                    updateSelection
                );
            });

            selectAll.addEventListener("click", () => {
                const allChecked = inputs.every(
                    (input) => input.checked
                );

                inputs.forEach((input) => {
                    input.checked = !allChecked;
                });

                updateSelection();
            });

            updateSelection();
        },

        preConfirm: () => {
            const container = Swal.getHtmlContainer();

            const fields = Array.from(
                container.querySelectorAll(
                    'input[name="productCopyField"]:checked'
                )
            ).map((input) => input.value);

            const remember = container.querySelector(
                "#productCopyRemember"
            ).checked;

            if (
                fields.length === 0 &&
                (!settingsMode || remember)
            ) {
                Swal.showValidationMessage(
                    "Оберіть хоча б одне поле."
                );

                return false;
            }

            return {
                fields,
                remember,
            };
        },
    });

    return result.isConfirmed
        ? result.value
        : null;
};