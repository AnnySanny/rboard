const {
    initializeApp,
    cert,
    getApps,
} = require("firebase-admin/app");

const { getFirestore } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");

if (getApps().length === 0) {
    initializeApp({
        credential: cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(
                /\\n/g,
                "\n"
            ),
        }),
    });
}

const db = getFirestore();

const CONTEST_ID = "christmas-2026";

const BOOT_LOCATIONS = [
    [1, "Конкурс", "Демонстраційний чобіток у правилах конкурсу"],

    [2, "Створення оголошення", "Верхній лівий кут другої фотографії"],

    [3, "Мої оголошення", "Верхній правий кут модального вікна підтвердження видалення"],

    [4, "Профіль", "Праворуч від імені користувача"],

    [5, "Редагування профілю", "Приватність профілю, біля «Не показувати місто»"],

    [6, "Про нас", "Праворуч від заголовка на банері"],

    [7, "Пошук", "Біля іконки пошуку, коли немає результатів"],

    [8, "Reels", "Верхня панель, перед кнопками зміни теми та закриття"],

    [9, "Чат", "Під текстом «Історії повідомлень поки немає»"],

    [10, "Головна", "Під фільтрами категорії «Інше»"],

    [11, "Головна", "Праворуч від «Додати своє оголошення»"],

    [12, "Наші партнери", "Верхній правий кут картки «Унікальний дизайн»"],

    [13, "Контакти", "По центру поля «Коментар»"],

    [14, "Допомога", "Після всіх інструкцій, перед футером"],

    [15, "Благодійні збори", "У першому зборі, праворуч від необхідної суми"],

    [16, "Правила сервісу", "Верхній правий кут блоку «Порушення правил»"],

    [17, "Статистика оголошень", "У центрі кільцевої діаграми «Типи оголошень»"],

    [18, "Створення оголошення", "Праворуч від заголовка «Додати оголошення»"],

    [19, "Додаткові контакти оголошення", "Після розгортання форми, між WhatsApp та Facebook"],

    [20, "Онбординг", "На третьому слайді, поверх зображення"],

    [21, "Обрані оголошення", "Верхній правий кут першої картки в категорії «Обрані»"],

    [22, "Профіль партнера з нерухомості", "Праворуч від заголовка «Об'єкти нерухомості»"],

    [23, "Особистий кабінет", "Нижня права частина блоку з годинником"],

    [24, "Повідомлення", "Поверх лівої іконки зеленого блоку «Telegram підключено»"],

    [25, "Видалення акаунта", "Перша форма видалення"],

    [26, "Особистий кабінет", "Між блоком привітання та «Моя статистика». Механіка з чотирма натисканнями"],

    [27, "Додати оголошення", "Верхній правий кут поля «Коментар», після введення щонайменше 10 символів"],

    [28, "Мої оголошення", "Між заголовком сторінки та пошуком/фільтрами. Кольорові чобітки"],

    [29, "Профіль користувача, відгуки", "На власному новому відгуку, залишеному в чужому профілі"],

    [30, "Головна, кінець сторінки", "У кінці всіх оголошень. Після кожних 10 оголошень підказка «Чобіток нижче ↓»"],

    [31, "Про нас", "Перед блоком «Про нас». Рухома стрічка з 15 чобітків, серед яких потрібно знайти правильний"],

    [32, "Головна", "На третій мініатюрі фотографій оголошення"],

    [33, "Партнери", "Остання картка у списку партнерів, розміром зі звичайну картку партнера"],

    [34, "Партнери", "Між блоками «Що дає партнерство?» та «Станьте частиною RBoard». Гра «Холодно чи гаряче»"],

    [35, "Збір для ЗСУ", "Переміщується між трьома позиціями на сторінці зборів. Потрібно натиснути тричі"],

    [36, "Правила", "Перед блоком «Поважайте інших користувачів». Гра з об'єднанням 16 чобітків до одного синього"],

    [37, "Допомога", "Рулетка: 3 чобітки в ряд, 20 прокрутів і чобіток зібрано"],

    [38, "Профіль", "Сторінка профілю користувача або партнера. Святкове колесо, 12 прокрутів і чобіток зібрано"],

    [39, "Контакти", "Гра «Світлофор» на сторінці контактів"],

    [40, "Деталі оголошення партнера з нерухомості", "Радар для пошуку прихованого чобітка курсором або пальцем"],
].map(([number, page, location]) => ({
    number,
    page,
    location,
}));

// Кеш відповідності ID та номерів чобітків

const CACHE_DURATION = 5 * 60 * 1000;

let bootsCache = null;
let bootsCacheUpdatedAt = 0;

const getBoots = async () => {
    if (
        bootsCache &&
        Date.now() - bootsCacheUpdatedAt < CACHE_DURATION
    ) {
        return bootsCache;
    }

    const snapshot = await db
        .collection("contests")
        .doc(CONTEST_ID)
        .collection("boots")
        .get();

    const items = snapshot.docs.map((document) => ({
        id: document.id,
        number: Number(document.data().number),
    }));

    const numbers = new Set(
        items.map((item) => item.number)
    );

    if (
        items.length !== BOOT_LOCATIONS.length ||
        numbers.size !== BOOT_LOCATIONS.length ||
        !BOOT_LOCATIONS.every((boot) =>
            numbers.has(boot.number)
        )
    ) {
        throw new Error(
            "Номери чобітків у Firestore не відповідають списку."
        );
    }

    bootsCache = items;
    bootsCacheUpdatedAt = Date.now();

    return items;
};

const response = (statusCode, data) => ({
    statusCode,
    headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
    },
    body: JSON.stringify(data),
});

exports.handler = async (event) => {
    if (event.httpMethod !== "POST") {
        return response(405, {
            success: false,
            message: "Method not allowed",
        });
    }

    const authorization =
        event.headers?.authorization ||
        event.headers?.Authorization ||
        "";

    if (!authorization.startsWith("Bearer ")) {
        return response(401, {
            success: false,
            message: "Необхідно авторизуватися.",
        });
    }

    let adminUid;

    try {
        const decodedToken = await getAuth().verifyIdToken(
            authorization.slice(7),
            true
        );

        adminUid = decodedToken.uid;
    } catch {
        return response(401, {
            success: false,
            message: "Необхідно повторно авторизуватися.",
        });
    }

    let uid;

    try {
        ({ uid } = JSON.parse(event.body || "{}"));
    } catch {
        return response(400, {
            success: false,
            message: "Некоректний запит.",
        });
    }

    if (
        typeof uid !== "string" ||
        !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)
    ) {
        return response(400, {
            success: false,
            message: "Некоректний користувач.",
        });
    }

    try {
        const adminSnapshot = await db
            .collection("users")
            .doc(adminUid)
            .get();

        if (
            !adminSnapshot.exists ||
            adminSnapshot.data().role !== "admin" ||
            adminSnapshot.data().blocked === true
        ) {
            return response(403, {
                success: false,
                message: "Недостатньо прав доступу.",
            });
        }

        const participantSnapshot = await db
            .collection("contests")
            .doc(CONTEST_ID)
            .collection("participants")
            .doc(uid)
            .get();

        if (!participantSnapshot.exists) {
            return response(404, {
                success: false,
                message: "Учасника не знайдено.",
            });
        }

        const participant = participantSnapshot.data();

        const foundBootIds = new Set(
            Array.isArray(participant.foundBootIds)
                ? participant.foundBootIds
                : []
        );

        const boots = await getBoots();

        const bootIds = new Set(
            boots.map((boot) => boot.id)
        );

        if (
            [...foundBootIds].some(
                (id) => !bootIds.has(id)
            )
        ) {
            return response(409, {
                success: false,
                message: "Прогрес учасника не відповідає каталогу.",
            });
        }

        // Отримуємо номери знайдених чобітків

        const foundNumbers = new Set(
            boots
                .filter((boot) => foundBootIds.has(boot.id))
                .map((boot) => boot.number)
        );

        // Формуємо список незнайдених

        const missingBoots = BOOT_LOCATIONS.filter(
            (boot) => !foundNumbers.has(boot.number)
        );

        return response(200, {
            success: true,
            foundCount: foundNumbers.size,
            totalBoots: BOOT_LOCATIONS.length,
            missingBoots,
        });

    } catch (error) {
        console.error(
            "Помилка отримання чобітків:",
            error
        );

        return response(500, {
            success: false,
            message:
                "Не вдалося отримати список чобітків. Перевірте номери в Firestore.",
        });
    }
};