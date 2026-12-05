
import {
    collection,
    getDocsFromServer,
    getAggregateFromServer,
    count,
    sum,
    query,
    where,
    orderBy,
    limit,
    startAfter,
} from "firebase/firestore";

import { auth, db } from "../../firebase";

export const FINANCE_COLLECTION = "finances";

const CACHE_DURATION = 5 * 60 * 1000;

let financeCache = null;

// Очищення кешу
export const invalidateFinancesCache = (uid) => {
    if (financeCache?.uid === uid) {
        financeCache = null;
    }
};

// Підрахунок фінансів
export const calculateFinanceTotals = (operations) => {
    const totals = operations.reduce(
        (acc, operation) => {
            if (operation.type === "income") {
                acc.income += operation.amountKop;
            }

            if (operation.type === "expense") {
                acc.expense += operation.amountKop;
            }

            return acc;
        },
        {
            income: 0,
            expense: 0,
        }
    );

    return {
        ...totals,
        balance: totals.income - totals.expense,
    };
};

// Отримання загальних підсумків з Firestore
const getFinanceSummary = async (collectionRef) => {
    const [incomeSnapshot, expenseSnapshot] =
        await Promise.all([
            getAggregateFromServer(
                query(
                    collectionRef,
                    where("type", "==", "income")
                ),
                {
                    total: sum("amountKop"),
                    entries: count(),
                }
            ),

            getAggregateFromServer(
                query(
                    collectionRef,
                    where("type", "==", "expense")
                ),
                {
                    total: sum("amountKop"),
                    entries: count(),
                }
            ),
        ]);

    const income = incomeSnapshot.data().total || 0;
    const expense = expenseSnapshot.data().total || 0;

    return {
        totals: {
            income,
            expense,
            balance: income - expense,
        },

        totalCount:
            incomeSnapshot.data().entries +
            expenseSnapshot.data().entries,
    };
};

const mapDocuments = (snapshot) =>
    snapshot.docs.map((item) => ({
        ...item.data(),
        id: item.id,
    }));

// Завантаження фінансових операцій
export const loadFinances = async (uid, requestedLimit = 10) => {
    if (!uid || auth.currentUser?.uid !== uid) {
        throw new Error("Необхідна авторизація");
    }

    // Створення або оновлення кешу
    if (
        !financeCache ||
        financeCache.uid !== uid ||
        Date.now() >= financeCache.expiresAt
    ) {
        financeCache = {
            uid,
            expiresAt: Date.now() + CACHE_DURATION,
            data: null,
            pending: Promise.resolve(),
        };
    }

    const cache = financeCache;

    // Послідовне виконання запитів, щоб уникнути
    // повторного паралельного завантаження
    const request = cache.pending.then(async () => {
        if (auth.currentUser?.uid !== uid) {
            throw new Error("Сесію змінено");
        }

        const collectionRef = collection(
            db,
            FINANCE_COLLECTION
        );

        const baseConstraints = [
            orderBy("createdAt", "desc"),
        ];

        // Початкове завантаження
        if (!cache.data) {
            const constraints = [...baseConstraints];

            if (requestedLimit !== Infinity) {
                constraints.push(limit(requestedLimit));
            }

            const snapshot = await getDocsFromServer(
                query(collectionRef, ...constraints)
            );

            const operations = mapDocuments(snapshot);

            let complete =
                requestedLimit === Infinity ||
                snapshot.size < requestedLimit;

            let totals;
            let totalCount;

            if (complete) {
                totals = calculateFinanceTotals(operations);
                totalCount = operations.length;
            } else {
                const summary =
                    await getFinanceSummary(collectionRef);

                totals = summary.totals;
                totalCount = summary.totalCount;

                complete =
                    operations.length >= totalCount;

                if (complete) {
                    totals =
                        calculateFinanceTotals(operations);

                    totalCount = operations.length;
                }
            }

            let oldestAt = null;

            if (complete) {
                oldestAt =
                    operations[operations.length - 1]
                        ?.createdAt || null;
            } else {
                // Отримуємо дату найстарішої операції
                // для формування списку місяців
                const oldestSnapshot =
                    await getDocsFromServer(
                        query(
                            collectionRef,
                            orderBy("createdAt", "asc"),
                            limit(1)
                        )
                    );

                oldestAt =
                    oldestSnapshot.docs[0]
                        ?.data()?.createdAt || null;
            }

            cache.data = {
                operations,
                totals,
                totalCount,
                oldestAt,
                complete,
                lastDoc:
                    snapshot.docs[
                        snapshot.docs.length - 1
                    ] || null,
            };

            return cache.data;
        }

        const cached = cache.data;

        // Якщо всі записи вже завантажено
        // або їх достатньо для вибраного ліміту
        if (
            cached.complete ||
            cached.operations.length >= requestedLimit
        ) {
            return cached;
        }

        // Дозавантаження лише відсутніх операцій
        const constraints = [...baseConstraints];

        if (cached.lastDoc) {
            constraints.push(
                startAfter(cached.lastDoc)
            );
        }

        const remaining =
            requestedLimit === Infinity
                ? Infinity
                : requestedLimit -
                  cached.operations.length;

        if (remaining !== Infinity) {
            constraints.push(limit(remaining));
        }

        const snapshot = await getDocsFromServer(
            query(collectionRef, ...constraints)
        );

        const newOperations = mapDocuments(snapshot);

        // Захист від випадкового дублювання
        const uniqueOperations = new Map(
            cached.operations.map((operation) => [
                operation.id,
                operation,
            ])
        );

        newOperations.forEach((operation) => {
            uniqueOperations.set(
                operation.id,
                operation
            );
        });

        const operations = [
            ...uniqueOperations.values(),
        ];

        const complete =
            requestedLimit === Infinity ||
            snapshot.size < remaining ||
            operations.length >= cached.totalCount;

        cache.data = {
            ...cached,

            operations,

            complete,

            totals: complete
                ? calculateFinanceTotals(operations)
                : cached.totals,

            totalCount: complete
                ? operations.length
                : cached.totalCount,

            oldestAt: complete
                ? operations[operations.length - 1]
                      ?.createdAt || null
                : cached.oldestAt,

            lastDoc:
                snapshot.docs[
                    snapshot.docs.length - 1
                ] || cached.lastDoc,
        };

        return cache.data;
    });

    cache.pending = request.catch(() => {});

    return request;
};
