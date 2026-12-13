import {
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";
import {
  managePartnershipWithProgress,
} from "../../../utils/partners/managePartnership";
import { Link } from "react-router-dom";
import {
  collection,
  collectionGroup,
  doc,
  onSnapshot,
  updateDoc,
  getDocsFromServer,
  query,
  where,
  Timestamp,
} from "firebase/firestore";
import Swal from "sweetalert2";

import {
  createAdminLog,
  ADMIN_LOG_ACTIONS,
} from "../../../utils/admin/adminLogger";
import { auth, db } from "../../../firebase";
import {
  Settings,
  Handshake,
  Unlink,
  RefreshCw,
  MessageCircle,
} from "lucide-react";
import UserStatisticsModal from "../../../components/admin/users/UserStatisticsModal";
import ResetPasswordModal from "../../../components/admin/users/ResetPasswordModal";
import {
  getPartnerSpecializationLabel,
} from "../../../utils/partners/partnerSpecializations";
import PartnerSpecializationModal from "../../../components/admin/users/PartnerSpecializationModal";
const Toast = Swal.mixin({
  background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  showCloseButton: true,
  timer: 3000,
  timerProgressBar: true,
});
const ONLINE_TIMEOUT = 5 * 60 * 1000;
const STATUS_FILTERS = [
  {
    value: "all",
    label: "Усі користувачі",
  },
  {
    value: "active",
    label: "Активні",
  },
  {
    value: "blocked",
    label: "Заблоковані",
  },
  {
    value: "online",
    label: "На платформі",
  },
  {
    value: "offline",
    label: "Не в мережі",
  },
  {
    value: "partners",
    label: "Партнери",
  },
];


const SORT_OPTIONS = [
  {
    value: "newest",
    label: "Спочатку нові",
  },
  {
    value: "oldest",
    label: "Спочатку старі",
  },
  {
    value: "mostListings",
    label: "Найбільше оголошень",
  },
  {
    value: "leastListings",
    label: "Найменше оголошень",
  },
  {
    value: "alphabetical",
    label: "За ім’ям",
  },
];
const getUserLimitOptions = (total, selectedLimit) => {
  const options = [10, 25, 50, 100]
    .filter((limit) => limit < total);

  const step =
    total >= 1000 ? 100 :
      total >= 500 ? 50 : 25;

  const middle =
    Math.round(total / 2 / step) * step;

  const extra =
    typeof selectedLimit === "number" &&
      selectedLimit < total &&
      !options.includes(selectedLimit)
      ? selectedLimit
      : middle;

  if (extra > 100 && extra < total) {
    options.push(extra);
  }

  return [...new Set(options)]
    .sort((a, b) => a - b);
};

const AdminUsers = () => {
  const [users, setUsers] =
    useState([]);
  const [userPresence, setUserPresence] = useState({});
  const [presenceNow, setPresenceNow] = useState(Date.now());

  const [listings, setListings] =
    useState([]);
  const [listingsRefreshKey, setListingsRefreshKey] =
    useState(0);

  const [listingsUpdatedAt, setListingsUpdatedAt] =
    useState(null);

  const [listingsError, setListingsError] =
    useState("");
  const [usersLoading, setUsersLoading] =
    useState(true);

  const [
    listingsLoading,
    setListingsLoading,
  ] = useState(true);

  const [usersError, setLoadError] =
    useState("");

  const loadError = usersError || listingsError;

  const [search, setSearch] =
    useState("");

  const [
    statusFilter,
    setStatusFilter,
  ] = useState("all");

  const [sortOrder, setSortOrder] =
    useState("newest");
  const [visibleUsersLimit, setVisibleUsersLimit] =
    useState(25);
  const [
    changingBlockId,
    setChangingBlockId,
  ] = useState(null);
  const [
    changingPartnerId,
    setChangingPartnerId,
  ] = useState(null);

  const [partnerUser, setPartnerUser] = useState(null);

  const [
    deletingId,
    setDeletingId,
  ] = useState(null);
  const [
    resettingPasswordId,
    setResettingPasswordId,
  ] = useState(null);
  const [passwordUser, setPasswordUser] = useState(null);
  const [passwordResetError, setPasswordResetError] = useState("");


  const [
    statisticsUser,
    setStatisticsUser,
  ] = useState(null);

  const loading =
    usersLoading ||
    listingsLoading;

  /*
   * Користувачі
   */
  useEffect(() => {
    const unsubscribe =
      onSnapshot(
        collection(db, "users"),

        (snapshot) => {
          const receivedUsers =
            snapshot.docs
              .filter((document) => {
                const data =
                  document.data();

                return (
                  data.role !== "admin"
                );
              })
              .map((document) => {
                const data =
                  document.data();

                return {
                  id: document.id,

                  login:
                    data.login || "",
                  avatarUrl:
                    data.avatarUrl || "",
                  phone:
                    data.phone || "",

                  email:
                    data.email || "",

                  role:
                    data.role || "user",

                  blocked:
                    data.blocked ===
                    true,
                  partner:
                    data.partner === true,

                  partnerType:
                    typeof data.partnerType === "string"
                      ? data.partnerType
                      : "",
                  createdAt:
                    data.createdAt ||
                    null,
                };
              });

          setUsers(
            receivedUsers
          );

          setUsersLoading(false);
        },

        (error) => {
          console.error(
            "Помилка завантаження користувачів:",
            error
          );

          setLoadError(
            "Не вдалося завантажити користувачів."
          );

          setUsersLoading(false);
        }
      );

    return unsubscribe;
  }, []);



  useEffect(() => {
    const activeSince = Timestamp.fromMillis(
      Date.now() - ONLINE_TIMEOUT
    );

    const sessionsQuery = query(
      collectionGroup(db, "sessions"),
      where("lastSeenAt", ">=", activeSince)
    );

    const unsubscribe = onSnapshot(
      sessionsQuery,

      (snapshot) => {
        const presence = {};
        const now = Date.now();

        snapshot.docs.forEach((sessionDoc) => {
          const userRef =
            sessionDoc.ref.parent.parent;

          // Враховуємо лише сесії з userPresence.
          if (
            userRef?.parent.path !== "userPresence"
          ) {
            return;
          }

          const uid = userRef.id;

          const lastSeenAt =
            sessionDoc.data().lastSeenAt?.toMillis?.();

          if (!uid || !Number.isFinite(lastSeenAt)) {
            return;
          }

          // Беремо найновішу сесію користувача.
          if (
            !presence[uid] ||
            lastSeenAt > presence[uid]
          ) {
            presence[uid] = lastSeenAt;
          }
        });

        setUserPresence(presence);
        setPresenceNow(now);
      },

      (error) => {
        console.error(
          "Помилка завантаження онлайн-статусів:",
          error
        );
      }
    );

    return unsubscribe;

  }, []);


  useEffect(() => {
    const interval = setInterval(() => {
      setPresenceNow(Date.now());
    }, 30000);

    return () => clearInterval(interval);
  }, []);



  /*
   * Усі оголошення.
   *
   * Вони потрібні для:
   * - кількості оголошень;
   * - статусів;
   * - сортування;
   * - статистики;
   * - каскадного видалення.
   */
  useEffect(() => {
    let active = true;

    const loadListings = async () => {
      setListingsLoading(true);
      setListingsError("");

      try {
        const snapshot = await getDocsFromServer(
          collection(db, "listings")
        );

        if (!active) return;

        const receivedListings = snapshot.docs.map(
          (document) => {
            const data = document.data();

            return {
              id: document.id,

              authorUid:
                data.author?.uid || null,

              title:
                data.title || "",

              status:
                data.status || "pending",

              type:
                data.type || "Інше",

              views:
                Number(data.views ?? 0),

              createdAt:
                data.createdAt || null,
            };
          }
        );

        setListings(receivedListings);

        setListingsUpdatedAt(Date.now());

      } catch (error) {
        if (!active) return;

        console.error(
          "Помилка завантаження оголошень:",
          error
        );

        setListingsError(
          "Не вдалося завантажити дані оголошень."
        );

      } finally {
        if (active) {
          setListingsLoading(false);
        }
      }
    };

    loadListings();

    return () => {
      active = false;
    };
  }, [listingsRefreshKey]);

  /*
   * Формуємо статистику
   * оголошень кожного користувача.
   */
  const usersWithStatistics =
    useMemo(() => {
      const listingsByUser =
        new Map();

      listings.forEach(
        (listing) => {
          if (
            !listing.authorUid
          ) {
            return;
          }

          if (
            !listingsByUser.has(
              listing.authorUid
            )
          ) {
            listingsByUser.set(
              listing.authorUid,
              []
            );
          }

          listingsByUser
            .get(
              listing.authorUid
            )
            .push(listing);
        }
      );

      return users.map(
        (user) => {
          const userListings =
            listingsByUser.get(
              user.id
            ) || [];

          const approved =
            userListings.filter(
              (listing) =>
                listing.status ===
                "approved"
            ).length;

          const pending =
            userListings.filter(
              (listing) =>
                listing.status ===
                "pending"
            ).length;

          /*
           * У твоєму проєкті
           * відхилений статус —
           * cancelled.
           */
          const cancelled =
            userListings.filter(
              (listing) =>
                listing.status ===
                "cancelled"
            ).length;

          const totalViews =
            userListings.reduce(
              (
                total,
                listing
              ) =>
                total +
                Number(
                  listing.views ??
                  0
                ),
              0
            );

          return {
            ...user,
            online:
              !user.blocked &&
              typeof userPresence[user.id] === "number" &&
              presenceNow - userPresence[user.id] >= 0 &&
              presenceNow - userPresence[user.id] < ONLINE_TIMEOUT,
            listings:
              userListings,

            listingsCount:
              userListings.length,

            approved,

            pending,

            cancelled,

            totalViews,
          };
        }
      );
    }, [users, listings, userPresence, presenceNow]);

  /*
   * Пошук + фільтри +
   * сортування
   */
  const filteredUsers =
    useMemo(() => {
      const normalizedSearch =
        search
          .trim()
          .toLowerCase();

      const result =
        usersWithStatistics.filter(
          (user) => {

            const matchesStatus =
              statusFilter === "all" ||
              (statusFilter === "blocked" && user.blocked) ||
              (statusFilter === "partners" && user.partner) ||
              (statusFilter === "active" && !user.blocked) ||
              (statusFilter === "online" && user.online) ||
              (statusFilter === "offline" && !user.online);

            const searchableText =
              [
                user.login,
                user.phone,
                user.email,
                user.id,
              ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            const matchesSearch =
              !normalizedSearch ||
              searchableText.includes(
                normalizedSearch
              );

            return (
              matchesStatus &&
              matchesSearch
            );
          }
        );

      result.sort(
        (first, second) => {
          if (
            sortOrder ===
            "alphabetical"
          ) {
            return first.login.localeCompare(
              second.login,
              "uk"
            );
          }

          if (
            sortOrder ===
            "mostListings"
          ) {
            return (
              second.listingsCount -
              first.listingsCount
            );
          }

          if (
            sortOrder ===
            "leastListings"
          ) {
            return (
              first.listingsCount -
              second.listingsCount
            );
          }

          const firstDate =
            getTimestamp(
              first.createdAt
            );

          const secondDate =
            getTimestamp(
              second.createdAt
            );

          if (
            sortOrder ===
            "oldest"
          ) {
            return (
              firstDate -
              secondDate
            );
          }

          return (
            secondDate -
            firstDate
          );
        }
      );

      return result;
    }, [
      usersWithStatistics,
      search,
      statusFilter,
      sortOrder,
    ]);
  const totalFilteredUsers = filteredUsers.length;

  const userLimitOptions = getUserLimitOptions(
    totalFilteredUsers,
    visibleUsersLimit
  );

  const selectedUserLimit =
    visibleUsersLimit === "all" ||
      visibleUsersLimit >= totalFilteredUsers
      ? "all"
      : String(visibleUsersLimit);

  const visibleUsers = filteredUsers.slice(
    0,
    visibleUsersLimit === "all"
      ? totalFilteredUsers
      : visibleUsersLimit
  );


  const handleResetPassword = async (user, newPassword) => {
    if (resettingPasswordId) return;

    setResettingPasswordId(user.id);
    setPasswordResetError("");

    try {
      const currentUser = auth.currentUser;

      if (!currentUser) {
        throw new Error(
          "Сесія завершена. Увійдіть повторно."
        );
      }

      const idToken = await currentUser.getIdToken();

      const response = await fetch(
        "/.netlify/functions/reset-user-password",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            uid: user.id,
            newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Не вдалося змінити пароль."
        );
      }

      // Закриваємо модалку
      setPasswordUser(null);

      // Журнал адміністратора — без пароля
      try {
        await createAdminLog({
          action:
            ADMIN_LOG_ACTIONS.USER_PASSWORD_RESET ||
            "user_password_reset",
          category: "users",
          title: "Скинуто пароль користувача",
          description:
            `Скинуто пароль користувача «${user.login || "Без імені"
            }».`,
          targetId: user.id,
          targetName: user.login || "Без імені",
        });
      } catch (logError) {
        console.error(
          "Помилка запису журналу:",
          logError
        );
      }

      Toast.fire({
        icon:
          data.sessionsRevoked === false
            ? "warning"
            : "success",
        title:
          data.sessionsRevoked === false
            ? "Пароль змінено, але сесії не відкликано"
            : "Пароль успішно змінено",
        timer: 3500,
      });

    } catch (error) {
      console.error("Помилка скидання пароля:", error);

      setPasswordResetError(
        error.message || "Не вдалося змінити пароль."
      );

    } finally {
      setResettingPasswordId(null);
    }
  };




  /*
   * Блокування /
   * розблокування
   */
  const handleToggleBlock =
    async (user) => {
      const willBlock =
        !user.blocked;

      const result =
        await Swal.fire({
          background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
          icon: willBlock
            ? "warning"
            : "question",

          title: willBlock
            ? "Заблокувати користувача?"
            : "Розблокувати користувача?",

          html: willBlock
            ? `
              <div style="line-height:1.6">
                Користувач
                <strong>${escapeHtml(
              user.login
            )}</strong>
                буде заблокований.
              </div>
            `
            : `
              <div style="line-height:1.6">
                Користувач
                <strong>${escapeHtml(
              user.login
            )}</strong>
                знову отримає доступ.
              </div>
            `,

          showCancelButton: true,

          confirmButtonText:
            willBlock
              ? "Заблокувати"
              : "Розблокувати",

          cancelButtonText:
            "Скасувати",

          confirmButtonColor:
            willBlock
              ? "#dc2626"
              : "#2563eb",

          cancelButtonColor:
            "#64748b",

          reverseButtons: true,
        });

      if (
        !result.isConfirmed
      ) {
        return;
      }

      try {
        setChangingBlockId(
          user.id
        );

        const userRef = doc(
          db,
          "users",
          user.id
        );

        if (willBlock) {
          /*
           * Якщо поля blocked
           * немає — updateDoc
           * просто створить його.
           */
          await updateDoc(
            userRef,
            {
              blocked: true,
            }
          );
        } else {
          /*
           * При розблокуванні
           * залишаємо blocked:false.
           *
           * Так у БД одразу видно
           * стан користувача.
           */
          await updateDoc(
            userRef,
            {
              blocked: false,
            }
          );
        }
        await createAdminLog({
          action:
            willBlock
              ? ADMIN_LOG_ACTIONS.USER_BLOCKED
              : ADMIN_LOG_ACTIONS.USER_UNBLOCKED,

          category:
            "users",

          title:
            willBlock
              ? "Заблоковано користувача"
              : "Розблоковано користувача",

          description:
            willBlock
              ? `Користувача «${user.login || "Без імені"}» заблоковано.`
              : `Користувача «${user.login || "Без імені"}» розблоковано.`,

          targetId:
            user.id,

          targetName:
            user.login || "Без імені",
        });
        await Swal.fire({
          background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
          toast: true,
          position: "top-end",
          icon: "success",

          title: willBlock
            ? "Користувача заблоковано"
            : "Користувача розблоковано",

          showConfirmButton:
            false,

          timer: 2000,

          timerProgressBar:
            true,
        });
      } catch (error) {
        console.error(
          "Помилка зміни блокування:",
          error
        );

        await Swal.fire({
          background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
          toast: true,
          position: "top-end",
          icon: "error",
          title:
            "Не вдалося змінити статус користувача",
          showConfirmButton:
            false,
          timer: 2500,
          timerProgressBar:
            true,
        });
      } finally {
        setChangingBlockId(
          null
        );
      }
    };





  const handleTogglePartner = async (
    user,
    { enabled, partnerType = user.partnerType || "" }
  ) => {

    if (
      changingPartnerId ||
      deletingId ||
      changingBlockId
    ) return;

    setChangingPartnerId(user.id);

    try {

      const result =
        await managePartnershipWithProgress({
          uid: user.id,
          enabled,
          partnerType,
        });

      setPartnerUser(null);

      if (!result.changed) return;
      if (result.affectedListings > 0) {
        setListingsRefreshKey(
          (current) => current + 1
        );
      }
      const titles = {
        granted: "Партнерство успішно надано",
        updated: "Спеціалізацію оновлено",
        terminated: "Партнерство розірвано",
        restored: "Партнерство відновлено",
      };

      Toast.fire({
        icon: "success",
        title: titles[result.action],

        ...(result.affectedListings > 0
          ? {
            text: `Оголошень змінено: ${result.affectedListings}`,
          }
          : {}),
      });

    } catch (error) {

      console.error(
        "Помилка керування партнерством:",
        error
      );

      Toast.fire({
        icon: "error",
        title: error.message ||
          "Не вдалося змінити партнерство",
      });

    } finally {

      setChangingPartnerId(null);

    }

  };


  const handleDelete = async (user) => {
    if (deletingId) return;

    const result = await Swal.fire({
      background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
      icon: "warning",
      title: "Повністю видалити користувача?",
      html: `
      <div style="line-height:1.7;color:rgb(var(--color-tertiary))">
        <p>
          Користувача
          <strong style="color:rgb(var(--color-primary))">
            ${escapeHtml(user.login || "Без імені")}
          </strong>
          буде видалено назавжди.
        </p>

        <p style="margin-top:12px">
          Будуть видалені акаунт Firebase Authentication,
          профіль, оголошення, фотографії,
          чати, повідомлення, відгуки,
          перегляди та записи обраного.
        </p>

        <p style="margin-top:12px;color:rgb(var(--color-danger));font-weight:600">
          Цю дію неможливо скасувати.
        </p>
      </div>
    `,
      showCancelButton: true,
      confirmButtonText: "Повністю видалити",
      cancelButtonText: "Скасувати",
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
      reverseButtons: true,
      focusCancel: true,
    });

    if (!result.isConfirmed) return;

    setDeletingId(user.id);

    try {
      const currentAdmin = auth.currentUser;

      if (!currentAdmin) {
        throw new Error(
          "Сесія завершена. Увійдіть повторно."
        );
      }

      const idToken = await currentAdmin.getIdToken();

      const response = await fetch(
        "/.netlify/functions/delete-user",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            uid: user.id,
          }),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok || data?.success !== true) {
        throw new Error(
          data?.message ||
          "Не вдалося повністю видалити користувача."
        );
      }
      setListings((current) =>
        current.filter(
          (listing) => listing.authorUid !== user.id
        )
      );
      // Закриваємо відкриту модалку статистики.
      setStatisticsUser((current) =>
        current?.id === user.id ? null : current
      );

      // Помилка журналу не скасовує успішне видалення.
      try {
        await createAdminLog({
          action: ADMIN_LOG_ACTIONS.USER_DELETED,
          category: "users",
          title: "Повністю видалено користувача",
          description:
            `Видалено користувача «${user.login || "Без імені"}» ` +
            `з Firebase Authentication, Firestore та пов'язаних даних.`,
          targetId: user.id,
          targetName: user.login || "Без імені",
        });
      } catch (logError) {
        console.error(
          "Помилка запису адміністративного журналу:",
          logError
        );
      }

      await Toast.fire({
        icon: "success",
        title: "Користувача повністю видалено",
        timer: 3000,
      });
    } catch (error) {
      console.error(
        "Помилка повного видалення користувача:",
        error
      );

      await Swal.fire({
        background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
        icon: "error",
        title: "Не вдалося завершити видалення",
        text:
          error?.message ||
          "Перевірте логи Netlify.",
        confirmButtonText: "Закрити",
        confirmButtonColor: "#2563eb",
      });
    } finally {
      setDeletingId(null);
    }
  };




  return (
    <div className="space-y-6">
      {/* Заголовок */}
      <section className="rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-sm font-bold uppercase tracking-[0.18em] text-accent">
              Адміністрування
            </span>

            <h1 className="mt-2 text-3xl font-black tracking-tight text-primary">
              Користувачі
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary">
              Керуйте користувачами,
              їхнім доступом та
              оголошеннями.
            </p>
          </div>

          {!loading &&
            !loadError && (
              <div className="flex flex-wrap items-center gap-2">
                <CounterBadge
                  label="Всього"
                  value={
                    users.length
                  }
                />

                <CounterBadge
                  label="Активні"
                  value={
                    users.filter(
                      (user) =>
                        !user.blocked
                    ).length
                  }
                  green
                />
                <CounterBadge
                  label="На платформі"
                  value={
                    usersWithStatistics.filter(
                      (user) => user.online
                    ).length
                  }
                  online
                />
                <CounterBadge
                  label="Заблоковані"
                  value={
                    users.filter(
                      (user) =>
                        user.blocked
                    ).length
                  }
                  red
                />
              </div>
            )}
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">

        <div className="min-w-0">
          <p className="text-sm font-semibold text-secondary">
            Статистика оголошень
          </p>

          <p className="text-xs text-tertiary">
            {listingsUpdatedAt
              ? `Оновлено: ${new Date(
                listingsUpdatedAt
              ).toLocaleString("uk-UA")}`
              : "Дані ще не завантажено"}
          </p>
        </div>

        <button
          type="button"
          disabled={
            listingsLoading ||
            Boolean(deletingId) ||
            Boolean(changingPartnerId)
          }
          onClick={() =>
            setListingsRefreshKey(
              (current) => current + 1
            )
          }
          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-semibold text-secondary transition hover:border-accent-border hover:bg-accent-soft hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={
              listingsLoading
                ? "animate-spin"
                : ""
            }
          />

          {listingsLoading
            ? "Оновлення..."
            : "Оновити"}
        </button>

      </div>
      {/* Пошук + фільтри */}
      <section className="rounded-3xl border border-border bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap">
          {/* Пошук */}
          <div className="relative flex-1 lg:min-w-[240px]">
            <SearchIcon />

            <input
              type="text"
              value={search}
              onChange={(event) =>
                setSearch(
                  event.target.value
                )
              }
              placeholder="Пошук за ім’ям, телефоном, поштою..."
              className="h-12 w-full rounded-xl border border-border bg-input pl-12 pr-4 text-sm font-medium text-primary outline-none transition placeholder:text-placeholder focus:border-accent focus:bg-input focus:ring-4 focus:ring-accent/20"
            />
          </div>

          {/* Статус */}
          <div className="relative lg:w-52">
            <select
              value={
                statusFilter
              }
              onChange={(event) =>
                setStatusFilter(
                  event.target.value
                )
              }
              className="h-12 w-full appearance-none rounded-xl border border-border bg-input px-4 pr-10 text-sm font-semibold text-secondary outline-none transition focus:border-accent focus:bg-input focus:ring-4 focus:ring-accent/20"
            >
              {STATUS_FILTERS.map(
                (option) => (
                  <option
                    key={
                      option.value
                    }
                    value={
                      option.value
                    }
                  >
                    {option.label}
                  </option>
                )
              )}
            </select>

            <SelectArrow />
          </div>

          {/* Сортування */}
          <div className="relative lg:w-60">
            <select
              value={sortOrder}
              onChange={(event) =>
                setSortOrder(
                  event.target.value
                )
              }
              className="h-12 w-full appearance-none rounded-xl border border-border bg-input px-4 pr-10 text-sm font-semibold text-secondary outline-none transition focus:border-accent focus:bg-input focus:ring-4 focus:ring-accent/20"
            >
              {SORT_OPTIONS.map(
                (option) => (
                  <option
                    key={
                      option.value
                    }
                    value={
                      option.value
                    }
                  >
                    {option.label}
                  </option>
                )
              )}
            </select>

            <SelectArrow />
          </div>
          {/* Кількість користувачів */}
          <div className="relative lg:w-56">
            <select
              aria-label="Кількість показаних користувачів"
              value={selectedUserLimit}
              disabled={totalFilteredUsers === 0 || loading}
              onChange={(event) =>
                setVisibleUsersLimit(
                  event.target.value === "all"
                    ? "all"
                    : Number(event.target.value)
                )
              }
              className="h-12 w-full appearance-none rounded-xl border border-border bg-input px-4 pr-10 text-sm font-semibold text-secondary outline-none transition focus:border-accent focus:bg-input focus:ring-4 focus:ring-accent/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {userLimitOptions.map((limit) => (
                <option key={limit} value={limit}>
                  Показано: {limit} із {totalFilteredUsers}
                </option>
              ))}

              <option value="all">
                {totalFilteredUsers === 0
                  ? "Показано: 0"
                  : `Показано: усі (${totalFilteredUsers})`}
              </option>
            </select>

            <SelectArrow />
          </div>
        </div>
      </section>

      {/* Завантаження */}
      {loading && (
        <section className="rounded-3xl border border-border bg-surface px-6 py-16 text-center shadow-card">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-border border-t-accent" />

          <p className="mt-4 text-sm font-semibold text-tertiary">
            Завантаження
            користувачів...
          </p>
        </section>
      )}

      {/* Помилка */}
      {!loading &&
        loadError && (
          <section className="rounded-3xl border border-danger-border bg-danger-soft px-6 py-10 text-center">
            <p className="font-semibold text-danger">
              {loadError}
            </p>
          </section>
        )}

      {/* Нічого немає */}
      {!loading &&
        !loadError &&
        filteredUsers.length ===
        0 && (
          <section className="rounded-3xl border border-border bg-surface px-6 py-16 text-center shadow-card">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-tertiary">
              <UsersIcon />
            </div>

            <h2 className="mt-4 text-lg font-black text-primary">
              Користувачів не
              знайдено
            </h2>

            <p className="mt-1 text-sm text-tertiary">
              Спробуйте змінити
              пошук або фільтри.
            </p>
          </section>
        )}

      {/* Таблиця */}
      {!loading &&
        !loadError &&
        filteredUsers.length >
        0 && (
          <section className="overflow-hidden rounded-3xl border border-border bg-surface shadow-card">
            {/* DESKTOP */}
            <div className="hidden w-full xl:block">
              <table className="w-full table-fixed">
                <colgroup>
                  <col style={{ width: "25%" }} />
                  <col style={{ width: "15%" }} />
                  <col style={{ width: "34%" }} />
                  <col style={{ width: "28%" }} />
                </colgroup>
                <thead className="border-b border-border bg-muted">
                  <tr>
                    <TableHeader>
                      Користувач
                    </TableHeader>

                    <TableHeader>
                      Контакт
                    </TableHeader>

                    <TableHeader>
                      Оголошення
                    </TableHeader>
                    <TableHeader
                      alignRight
                    >
                      Дії
                    </TableHeader>
                  </tr>
                </thead>

                <tbody className="divide-y divide-border">
                  {visibleUsers.map(
                    (user, index) => (
                      <UserRow
                        index={index + 1}
                        key={
                          user.id
                        }
                        user={user}
                        changingBlock={
                          changingBlockId ===
                          user.id
                        }
                        deleting={
                          deletingId ===
                          user.id
                        }
                        changingPartner={
                          changingPartnerId === user.id
                        }
                        onTogglePartner={() =>
                          setPartnerUser(user)
                        }
                        onStatistics={() =>
                          setStatisticsUser(
                            user
                          )
                        }
                        onToggleBlock={() =>
                          handleToggleBlock(
                            user
                          )
                        }
                        onDelete={() =>
                          handleDelete(
                            user
                          )
                        }
                        resettingPassword={
                          resettingPasswordId === user.id
                        }
                        onResetPassword={() => {
                          setPasswordResetError("");
                          setPasswordUser(user);
                        }}
                      />
                    )
                  )}
                </tbody>
              </table>
            </div>

            {/* MOBILE / TABLET */}
            <div className="space-y-4 bg-[#f5f8ff] dark:bg-page p-3 sm:p-5 xl:hidden">
              {visibleUsers.map(
                (user) => (
                  <UserMobileCard
                    key={user.id}
                    user={user}
                    changingBlock={
                      changingBlockId ===
                      user.id
                    }
                    deleting={
                      deletingId ===
                      user.id
                    }
                    changingPartner={
                      changingPartnerId === user.id
                    }
                    onTogglePartner={() =>
                      setPartnerUser(user)
                    }
                    onStatistics={() =>
                      setStatisticsUser(
                        user
                      )
                    }
                    onToggleBlock={() =>
                      handleToggleBlock(
                        user
                      )
                    }
                    onDelete={() =>
                      handleDelete(
                        user
                      )
                    }
                    resettingPassword={
                      resettingPasswordId === user.id
                    }
                    onResetPassword={() => {
                      setPasswordResetError("");
                      setPasswordUser(user);
                    }}
                  />
                )
              )}
            </div>
          </section>
        )}

      {/* Статистика */}
      {statisticsUser && (
        <UserStatisticsModal
          user={
            statisticsUser
          }
          onClose={() =>
            setStatisticsUser(
              null
            )
          }
        />
      )}

      {/* Модалка скидання пароля */}
      {passwordUser && (
        <ResetPasswordModal
          user={passwordUser}
          loading={resettingPasswordId === passwordUser.id}
          error={passwordResetError}
          onClose={() => {
            if (resettingPasswordId) return;

            setPasswordUser(null);
            setPasswordResetError("");
          }}
          onSubmit={(newPassword) =>
            handleResetPassword(passwordUser, newPassword)
          }
        />
      )}
      {/* Налаштування партнерства */}
      {partnerUser && (
        <PartnerSpecializationModal
          user={partnerUser}
          loading={changingPartnerId === partnerUser.id}
          onClose={() => {
            if (changingPartnerId) return;
            setPartnerUser(null);
          }}
          onSave={(partnerType) =>
            handleTogglePartner(partnerUser, {
              enabled: true,
              partnerType,
            })
          }
          onDisable={() =>
            handleTogglePartner(partnerUser, {
              enabled: false,
            })
          }
        />
      )}
    </div>
  );
};

const UserNameLink = ({ user }) => {

  const containerRef = useRef(null);
  const textRef = useRef(null);

  const [overflow, setOverflow] = useState(0);

  useEffect(() => {

    const container = containerRef.current;
    const text = textRef.current;

    if (!container || !text) return;

    const checkOverflow = () => {
      setOverflow(
        Math.max(0, text.scrollWidth - container.clientWidth)
      );
    };

    checkOverflow();

    const observer = new ResizeObserver(checkOverflow);

    observer.observe(container);
    observer.observe(text);

    return () => observer.disconnect();

  }, [user.login]);

  return (
    <Link
      to={`/dashboard/users/${encodeURIComponent(user.id)}`}
      title={user.login || "Без імені"}
      className="group/name relative block w-full min-w-0 max-w-[180px] overflow-hidden font-black text-primary transition-colors hover:text-accent"
      style={{
        "--name-overflow": `-${overflow}px`,
        "--name-duration": `${Math.max(2, overflow / 35)}s`,
      }}
    >
      <span
        ref={containerRef}
        className="block w-full truncate"
      >
        {user.login || "Без імені"}
      </span>

      <span
        ref={textRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 w-max whitespace-nowrap invisible"
      >
        {user.login || "Без імені"}
      </span>

      {overflow > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden overflow-hidden bg-surface group-hover/name:block group-focus-visible/name:block"
        >
          <span className="user-name-scroll block w-max whitespace-nowrap">
            {user.login || "Без імені"}
          </span>
        </span>
      )}

    </Link>
  );
};
/*
 * Desktop рядок
 */
const UserRow = ({
  user,
  changingBlock,
  deleting,
  resettingPassword,
  onStatistics,
  onToggleBlock,
  onResetPassword,
  onDelete,
  changingPartner,
  onTogglePartner,
  index,
}) => {
  return (
    <tr
      className={`transition ${user.blocked
        ? "bg-danger-soft/70 hover:bg-danger-soft"
        : "hover:bg-hover/80"
        }`}
    >
      {/* Користувач */}
      <td className="px-6 py-5">
        <div className="flex items-center gap-3">
          <span className="flex h-7 min-w-[28px] shrink-0 items-center justify-center self-center rounded-lg bg-muted px-1.5 text-xs font-semibold tabular-nums text-tertiary">
            {index}
          </span>
          <UserAvatar
            name={user.login}
            avatarUrl={user.avatarUrl}
          />

          <div className="min-w-0 flex-1">

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {user.partner && (
                <span
                  title={getPartnerSpecializationLabel(user.partnerType)}
                  className="inline-flex items-center gap-1 rounded-full border border-warning-border bg-warning-soft px-2 py-1 text-[10px] font-bold text-warning"
                >
                  <Handshake size={12} />
                  {getPartnerSpecializationLabel(user.partnerType)}
                </span>
              )}
              <UserNameLink user={user} />

              <UserStatus
                blocked={user.blocked}
                online={user.online}
              />

            </div>


            <p className="mt-1 text-xs text-tertiary">
              {formatDate(
                user.createdAt
              )}
            </p>
          </div>
        </div>
      </td>
      {/* Контакт */}
      <td className="min-w-0 px-6 py-5">
        <p
          className="
      w-full overflow-hidden text-ellipsis
      whitespace-nowrap
      text-xs font-bold text-accent
    "
          title={user.email || user.phone || "Не вказано"}
        >
          {user.email || user.phone || "Не вказано"}
        </p>
      </td>

      {/* Оголошення */}
      <td className="px-6 py-5">
        <ListingsStats
          user={user}
        />
      </td>


      {/* Дії */}
      <td className="px-6 py-5">
        <div className="flex justify-end gap-2">
          <StatisticsButton
            onClick={
              onStatistics
            }
          />
          <ChatButton user={user} />
          <PartnerButton
            partner={user.partner}
            loading={changingPartner}
            disabled={
              deleting ||
              changingBlock ||
              resettingPassword ||
              (!user.partner && user.blocked)
            }
            onClick={onTogglePartner}
          />
          <ResetPasswordButton
            loading={resettingPassword}
            disabled={deleting || changingBlock}
            onClick={onResetPassword}
          />
          <BlockButton
            blocked={
              user.blocked
            }
            loading={
              changingBlock
            }
            onClick={
              onToggleBlock
            }
          />
          <DeleteButton
            loading={deleting}
            onClick={onDelete}
          />
        </div>
      </td>
    </tr>
  );
};

/*
 * Mobile картка
 */

const UserMobileCard = ({
  user,
  changingBlock,
  deleting,
  resettingPassword,
  onStatistics,
  onToggleBlock,
  onResetPassword,
  onDelete,
  changingPartner,
  onTogglePartner,
}) => {
  return (
    <article
      className={`relative overflow-hidden rounded-2xl
    border p-4 shadow-card transition-all duration-200
    sm:p-5 hover:shadow-elevated ${user.blocked
          ? "border-danger-border bg-danger-soft/70 hover:border-danger"
          : "border-border bg-surface hover:border-accent-border"
        }`}
    >
      <div
        className={`
    absolute inset-x-0 top-0 h-[3px]
    ${user.blocked
            ? "bg-danger"
            : user.online
              ? "bg-success"
              : "bg-accent"
          }
  `}
      />
      <div className="flex items-start gap-3">
        <UserAvatar
          name={user.login}
          avatarUrl={user.avatarUrl}
        />

        <div className="min-w-0 flex-1">
          {user.partner && (
            <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-warning-border bg-warning-soft px-2 py-1 text-[10px] font-bold text-warning">
              <Handshake size={12} />
              {getPartnerSpecializationLabel(user.partnerType)}
            </span>
          )}
          <Link
            to={`/dashboard/users/${encodeURIComponent(user.id)}`}
            className="block w-fit max-w-full truncate text-sm font-black text-primary transition hover:text-accent"
            title={`Переглянути профіль: ${user.login || "Без імені"}`}
          >
            {user.login || "Без імені"}
          </Link>
          <div className="mt-1">
            <UserStatus
              blocked={user.blocked}
              online={user.online}
            />
          </div>
          <p className="mt-1 break-all text-xs font-medium text-tertiary">
            {user.email || user.phone || "Контакт не вказано"}
          </p>

          <p className="mt-1 text-[11px] text-tertiary">
            Реєстрація: {formatDate(user.createdAt)}
          </p>
        </div>

        <Link
          to={`/dashboard/users/${encodeURIComponent(user.id)}`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-tertiary transition hover:border-accent-border hover:bg-accent-soft hover:text-accent"
          aria-label="Переглянути профіль"
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </Link>
      </div>


      <div className="mt-4 rounded-2xl border border-border bg-muted p-3">

        <ListingsStats
          user={user}
          mobile
        />

      </div>

      <div className="mt-4 grid grid-cols-3 justify-items-center gap-2 min-[400px]:grid-cols-6">

        {/* Статистика */}

        <StatisticsButton
          onClick={onStatistics}
        />
        {/* Написати користувачу */}
        <ChatButton user={user} />
        {/* Партнерство */}

        <PartnerButton
          partner={user.partner}
          loading={changingPartner}
          disabled={
            deleting ||
            changingBlock ||
            resettingPassword ||
            (!user.partner && user.blocked)
          }
          onClick={onTogglePartner}
        />

        {/* Пароль */}

        <ResetPasswordButton
          loading={resettingPassword}
          disabled={deleting || changingBlock}
          onClick={onResetPassword}
        />

        {/* Блокування */}

        <BlockButton
          blocked={user.blocked}
          loading={changingBlock}
          onClick={onToggleBlock}
        />

        {/* Видалення */}

        <DeleteButton
          loading={deleting}
          onClick={onDelete}
        />

      </div>
    </article>
  );
};


const ListingsStats = ({
  user,
  mobile = false,
}) => {

  const total = user.listingsCount || 0;

  const items = [
    {
      key: "approved",
      label: "Активні",
      value: user.approved || 0,
      color: "text-success",
      background: "bg-success",
    },
    {
      key: "pending",
      label: "Перевірка",
      value: user.pending || 0,
      color: "text-warning",
      background: "bg-warning",
    },
    {
      key: "cancelled",
      label: "Скасовані",
      value: user.cancelled || 0,
      color: "text-danger",
      background: "bg-danger",
    },
  ];

  return (

    <div className="min-w-0 w-full space-y-2">

      {/* Загальна кількість */}

      <div className={`flex items-center gap-2 ${mobile ? "justify-between" : ""
        }`}>

        {mobile && (
          <span className="text-xs font-medium text-tertiary">
            Оголошення
          </span>
        )}

        <span className="text-xl font-bold tabular-nums tracking-tight text-primary">
          {total}
        </span>

        {!mobile && (
          <span className="text-xs text-tertiary">
            оголошень
          </span>
        )}

      </div>


      {/* Діаграма */}

      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-hover">

        {total > 0 && items.map((item) => (

          <div
            key={item.key}
            title={`${item.label}: ${item.value}`}
            className={`h-full shrink-0 transition-all duration-500 ${item.background}`}
            style={{
              width: `${(item.value / total) * 100}%`,
            }}
          />

        ))}

      </div>


      {/* Показники */}

      <div className={`grid grid-cols-3 ${mobile ? "gap-2" : "gap-1"
        }`}>

        {items.map((item) => (

          <div
            key={item.key}
            title={`${item.label}: ${item.value}`}
            className={`min-w-0 ${mobile
              ? "flex flex-col items-center gap-0.5"
              : "flex flex-wrap items-center gap-x-1"
              }`}
          >

            <div className="flex items-center gap-1">

              {!mobile && (
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${item.background}`} />
              )}

              <span className={`font-semibold tabular-nums ${item.color} ${mobile ? "text-base" : "text-xs"
                }`}>

                {item.value}

              </span>

            </div>

            <span className={`text-tertiary ${mobile ? "text-xs" : "text-[10px]"
              }`}>

              {item.label}

            </span>

          </div>

        ))}

      </div>

    </div>

  );
};

/*
 * Статус користувача
 */

const UserStatus = ({
  blocked,
  online,
}) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium ${blocked
      ? "text-danger"
      : online
        ? "text-success"
        : "text-tertiary"
      }`}
  >
    <span
      className={`h-2 w-2 shrink-0 rounded-full ${blocked
        ? "bg-danger"
        : online
          ? "bg-success"
          : "bg-tertiary"
        }`}
    />

    {blocked
      ? "Заблоковано"
      : online
        ? "На платформі"
        : "Не в мережі"}
  </span>
);


/*
 * Кнопки desktop
 */
const StatisticsButton = ({
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent transition hover:border-accent-border hover:bg-accent/20"
    title="Статистика"
  >
    <ChartIcon />
  </button>
);
const ChatButton = ({ user }) => {
  const disabled =
    user.blocked ||
    user.role === "admin" ||
    user.id === auth.currentUser?.uid;

  if (disabled) {
    return (
      <button
        type="button"
        disabled
        title="Листування недоступне"
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-muted text-tertiary opacity-50 cursor-not-allowed"
      >
        <MessageCircle size={19} strokeWidth={1.8} />
      </button>
    );
  }

  return (
    <Link
      to={`/dashboard/chats?to=${encodeURIComponent(user.id)}`}
      state={{
        supportRecipient: {
          uid: user.id,
          name: user.login || "Користувач",
          avatarUrl: user.avatarUrl || null,
        },
      }}
      title="Написати користувачу"
      aria-label="Написати користувачу"
      className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent transition hover:border-accent hover:bg-accent/20"
    >
      <MessageCircle size={19} strokeWidth={1.8} />
    </Link>
  );
};
const PartnerButton = ({
  partner,
  loading,
  disabled,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={loading || disabled}
    title={partner ? "Скасувати партнерство" : "Зробити партнером"}
    aria-label={partner ? "Скасувати партнерство" : "Зробити партнером"}
    className={`flex h-10 w-10 items-center justify-center rounded-xl border transition disabled:cursor-not-allowed disabled:opacity-50 ${partner
      ? "border-danger-border bg-danger-soft text-danger hover:bg-danger/15"
      : "border-border bg-muted text-tertiary hover:border-warning-border hover:bg-warning-soft hover:text-warning"
      }`}
  >
    {loading ? (
      <Spinner />
    ) : partner ? (
      <Unlink size={19} strokeWidth={1.8} />
    ) : (
      <Handshake size={19} strokeWidth={1.8} />
    )}
  </button>
);
const BlockButton = ({
  blocked,
  loading,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={loading}
    className={`flex h-10 w-10 items-center justify-center rounded-xl border transition disabled:cursor-not-allowed disabled:opacity-50 ${blocked
      ? "border-success-border bg-success-soft text-success hover:bg-success/15"
      : "border-danger-border bg-danger-soft text-danger hover:bg-danger/15"
      }`}
    title={
      blocked
        ? "Розблокувати"
        : "Заблокувати"
    }
  >
    {loading ? (
      <Spinner />
    ) : blocked ? (
      <UnlockIcon />
    ) : (
      <LockIcon />
    )}
  </button>
);
const ResetPasswordButton = ({
  loading,
  disabled,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={loading || disabled}
    className="
      flex h-10 w-10 items-center justify-center
      rounded-xl border border-border
      bg-muted text-secondary
      transition
      hover:border-accent-border
      hover:bg-accent-soft hover:text-accent
      disabled:cursor-not-allowed
      disabled:opacity-50
    "
    title="Скинути пароль"
    aria-label="Скинути пароль користувача"
  >
    {loading ? (
      <Spinner />
    ) : (
      <Settings size={19} strokeWidth={2} />
    )}
  </button>
);
const DeleteButton = ({
  loading,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={loading}
    className="flex h-10 w-10 items-center justify-center rounded-xl border border-danger-border bg-danger-soft text-danger transition hover:border-danger-border hover:bg-danger/15 hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
    title="Видалити користувача"
  >
    {loading ? (
      <Spinner />
    ) : (
      <TrashIcon />
    )}
  </button>
);


/*
 * Допоміжні компоненти
 */
const CounterBadge = ({
  label,
  value,
  green,
  red,
  online,
}) => {
  let className =
    "bg-accent-soft text-accent";

  if (green) {
    className =
      "bg-success-soft text-success";
  }

  if (red) {
    className =
      "bg-danger-soft text-danger";
  }
  if (online) {
    className = "bg-teal-50 dark:bg-teal-500/15 text-teal-600 dark:text-teal-300";
  }
  return (
    <div
      className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-medium sm:px-3 sm:py-2 sm:text-xs ${className}`}
    >
      {label}: {value}
    </div>
  );
};

const TableHeader = ({
  children,
  alignRight,
}) => (
  <th
    className={`px-6 py-4 text-xs font-bold uppercase tracking-wide text-tertiary ${alignRight
      ? "text-right"
      : "text-left"
      }`}
  >
    {children}
  </th>
);

const UserAvatar = ({
  name,
  avatarUrl,
}) => {

  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);

  const initials =
    name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U";

  const hasAvatar =
    Boolean(avatarUrl) &&
    failedAvatarUrl !== avatarUrl;

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-accent-soft text-sm font-black text-accent">

      {hasAvatar ? (

        <img
          src={avatarUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
          onError={() => setFailedAvatarUrl(avatarUrl)}
        />

      ) : (

        initials

      )}

    </div>
  );
};

/*
 * Helpers
 */
const getTimestamp = (
  value
) => {
  if (!value) {
    return 0;
  }

  const date =
    value?.toDate?.() ||
    new Date(value);

  return Number.isNaN(
    date.getTime()
  )
    ? 0
    : date.getTime();
};

const formatDate = (
  value
) => {
  if (!value) {
    return "Дата не вказана";
  }

  const date =
    value?.toDate?.() ||
    new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "Дата не вказана";
  }

  return date.toLocaleDateString(
    "uk-UA",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
};

const escapeHtml = (
  value = ""
) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll(
      "'",
      "&#039;"
    );

/*
 * Icons
 */
const SearchIcon = () => (
  <svg
    className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-tertiary"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <circle
      cx="11"
      cy="11"
      r="8"
    />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

const SelectArrow = () => (
  <svg
    className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-tertiary"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

const ChartIcon = () => (
  <svg
    className="h-5 w-5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
  >
    <path d="M4 20V10" />
    <path d="M10 20V4" />
    <path d="M16 20v-7" />
    <path d="M22 20H2" />
  </svg>
);

const LockIcon = () => (
  <svg
    className="h-5 w-5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <rect
      x="5"
      y="10"
      width="14"
      height="11"
      rx="2"
    />
    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
  </svg>
);

const UnlockIcon = () => (
  <svg
    className="h-5 w-5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <rect
      x="5"
      y="10"
      width="14"
      height="11"
      rx="2"
    />
    <path d="M8 10V7a4 4 0 0 1 7.5-2" />
  </svg>
);

const TrashIcon = () => (
  <svg
    className="h-5 w-5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
  >
    <path d="M3 6h18" />
    <path d="M8 6V4h8v2" />
    <path d="M19 6l-1 14H6L5 6" />
    <path d="M10 11v5" />
    <path d="M14 11v5" />
  </svg>
);

const UsersIcon = () => (
  <svg
    className="h-7 w-7"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle
      cx="9"
      cy="7"
      r="4"
    />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
  </svg>
);

const Spinner = () => (
  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
);

export default AdminUsers;