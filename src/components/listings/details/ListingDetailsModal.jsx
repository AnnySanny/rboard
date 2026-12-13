import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCurrentUser } from "../../../context/CurrentUserContext";
import {
  Phone,
  Instagram,
  Facebook,
  Copy,
  Mail,
  MessageCircle,
} from "lucide-react";


import {
  CONTACT_TYPES,
  detectContactType,
  getContactHref,
} from "../../../utils/listings/contactUtils";
import {
  FaTelegramPlane,
  FaViber,
  FaWhatsapp,
  FaTiktok,
} from "react-icons/fa";
import { registerListingView } from "../../../utils/listings/listingViews";
import Swal from "sweetalert2";
import ListingImageGallery from "../media//ListingImageGallery";
import RelatedListings from "../cards/RelatedListings";
import ListingAuthor from "./ListingAuthor";
import ListingAdditionalLinksDisplay from "../details/ListingAdditionalLinksDisplay";
const formatDate = (value) => {
  if (!value) {
    return "Не вказано";
  }

  const normalizedDate =
    value instanceof Date ? value : new Date(value);

  if (Number.isNaN(normalizedDate.getTime())) {
    return "Не вказано";
  }

  return normalizedDate.toLocaleDateString("uk-UA", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getAdditionalContactValue = (
  additional,
  key
) => {
  const item = additional?.[key];

  // Старий формат Firestore:
  // telegram: "@username"
  if (typeof item === "string") {
    return item.trim();
  }

  // Новий/формовий формат:
  // telegram: {
  //     enabled: true,
  //     value: "@username"
  // }
  if (
    item &&
    typeof item === "object" &&
    item.enabled === true &&
    typeof item.value === "string"
  ) {
    return item.value.trim();
  }

  return "";
};

const getContactRows = (
  listing,
  hideMainPhone = false
) => {
  if (!listing) {
    return {
      phoneRows: [],
      links: [],
    };
  }

  const phoneRows = [];
  const links = [];

  const addPhone = (
    key,
    value,
    service = "main"
  ) => {
    const trimmed = String(
      value || ""
    ).trim();

    if (!trimmed) {
      return;
    }

    const normalized =
      trimmed.replace(/\D/g, "");

    if (!normalized) {
      return;
    }

    const existingRow =
      phoneRows.find(
        (row) =>
          row.normalized ===
          normalized
      );

    if (existingRow) {
      if (
        !existingRow.services.includes(
          service
        )
      ) {
        existingRow.services.push(
          service
        );
      }

      return;
    }

    phoneRows.push({
      key,
      normalized,
      value: trimmed,
      services: [service],
    });
  };

  const addLink = (
    key,
    value,
    service,
    type = "link"
  ) => {
    const trimmed = String(
      value || ""
    ).trim();

    if (!trimmed) {
      return;
    }

    links.push({
      key,
      service,
      type,
      value: trimmed,
      href:
        getContactHref(
          trimmed
        ),
    });
  };

  /*
   * ОСНОВНИЙ КОНТАКТ
   *
   * Для гостя це тепер може бути:
   * телефон
   * email
   * Telegram
   * Instagram
   * Facebook
   * WhatsApp
   * Viber
   */
  const mainContact =
    listing.contactOriginal ||
    listing.contact ||
    "";

  if (mainContact && !hideMainPhone) {
    const mainType =
      detectContactType(
        mainContact
      );

    switch (mainType) {
      case CONTACT_TYPES.PHONE:
        addPhone(
          "main",
          mainContact,
          "main"
        );
        break;

      case CONTACT_TYPES.EMAIL:
        addLink(
          "main-email",
          mainContact,
          "email",
          "email"
        );
        break;

      case CONTACT_TYPES.TELEGRAM:
        addLink(
          "main-telegram",
          mainContact,
          "telegram"
        );
        break;

      case CONTACT_TYPES.INSTAGRAM:
        addLink(
          "main-instagram",
          mainContact,
          "instagram"
        );
        break;

      case CONTACT_TYPES.FACEBOOK:
        addLink(
          "main-facebook",
          mainContact,
          "facebook"
        );
        break;

      case CONTACT_TYPES.WHATSAPP:
        addLink(
          "main-whatsapp",
          mainContact,
          "whatsapp"
        );
        break;

      case CONTACT_TYPES.VIBER:
        addLink(
          "main-viber",
          mainContact,
          "viber"
        );
        break;

      default:
        break;
    }
  }

  /*
   * ДОДАТКОВІ КОНТАКТИ
   * авторизованого користувача.
   */
  const additional =
    listing.additionalContacts || {};

  const telegram =
    getAdditionalContactValue(
      additional,
      "telegram"
    );

  const viber =
    getAdditionalContactValue(
      additional,
      "viber"
    );

  const whatsapp =
    getAdditionalContactValue(
      additional,
      "whatsapp"
    );

  const instagram =
    getAdditionalContactValue(
      additional,
      "instagram"
    );
  const tiktok =
    getAdditionalContactValue(
      additional,
      "tiktok"
    );
  const facebook =
    getAdditionalContactValue(
      additional,
      "facebook"
    );

  /*
   * Telegram може бути як номером,
   * так і @username / t.me.
   */
  if (telegram) {
    const telegramType =
      detectContactType(
        telegram
      );

    if (
      telegramType ===
      CONTACT_TYPES.PHONE
    ) {
      addPhone(
        "telegram",
        telegram,
        "telegram"
      );
    } else {
      addLink(
        "telegram",
        telegram,
        "telegram"
      );
    }
  }

  /*
   * Viber та WhatsApp у додаткових
   * контактах зараз зберігаються
   * переважно як номери.
   */
  if (viber) {
    addPhone(
      "viber",
      viber,
      "viber"
    );
  }

  if (whatsapp) {
    addPhone(
      "whatsapp",
      whatsapp,
      "whatsapp"
    );
  }

  if (instagram) {
    addLink(
      "instagram",
      instagram,
      "instagram"
    );
  }
  if (tiktok) {
    addLink(
      "tiktok",
      tiktok,
      "tiktok"
    );
  }
  if (facebook) {
    addLink(
      "facebook",
      facebook,
      "facebook"
    );
  }

  return {
    phoneRows,
    links,
  };
};

const getRemainingTime = (
  expiresAt,
  currentTime
) => {
  if (!expiresAt) {
    return null;
  }

  const expirationDate =
    expiresAt instanceof Date
      ? expiresAt
      : new Date(expiresAt);

  if (
    Number.isNaN(
      expirationDate.getTime()
    )
  ) {
    return null;
  }

  const difference =
    expirationDate.getTime() -
    currentTime;

  if (difference <= 0) {
    return null;
  }

  const totalMinutes =
    Math.floor(
      difference / (1000 * 60)
    );

  const days =
    Math.floor(
      totalMinutes / (60 * 24)
    );

  const hours =
    Math.floor(
      (totalMinutes % (60 * 24)) /
      60
    );

  const minutes =
    totalMinutes % 60;

  return {
    days,
    hours,
    minutes,
  };
};

const getSafeUrl = (value) => {
  const trimmed = String(value || "").trim();

  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  ) {
    return trimmed;
  }

  return `https://${trimmed}`;
};
const ListingDetailsModal = ({
  listing,
  relatedCandidates,
  onClose,
  onSelectRelated,
  showPhotoItem = false,
  preview = false,
  previewProfile = null,
}) => {
  const navigate = useNavigate();

  const { currentUser, status } = useCurrentUser();

  const authUnavailable =
    status !== "ready" &&
    status !== "guest";

  const authorUid = listing?.author?.uid || null;

  const handleOpenChat = async () => {
    if (authUnavailable) return;

    if (!currentUser) {
      await Swal.fire({
        icon: "info",
        title: "Потрібна авторизація",
        text: "Щоб написати автору, увійдіть у свій обліковий запис RBoard.",
        confirmButtonText: "Зрозуміло",
        confirmButtonColor: "#2563eb",
        background: "rgb(var(--color-elevated))",
        color: "rgb(var(--color-primary))",
      });
      return;
    }

    if (!authorUid || !listing?.id) return;

    if (currentUser.uid === authorUid) {
      await Swal.fire({
        icon: "info",
        title: "Це ваше оголошення",
        text: "Ви не можете написати повідомлення самому собі.",
        confirmButtonText: "Зрозуміло",
        confirmButtonColor: "#2563eb",
        background: "rgb(var(--color-elevated))",
        color: "rgb(var(--color-primary))",
      });
      return;
    }

    const params = new URLSearchParams({
      to: authorUid,
      listing: listing.id,
    });

    navigate(`/user/chats?${params.toString()}`);
  };
  const [currentTime, setCurrentTime] =
    useState(Date.now());
  const modalRef = useRef(null);
  useEffect(() => {
    if (!listing?.id) return;

    modalRef.current?.scrollTo({
      top: 0,
      behavior: "instant",
    });
  }, [listing?.id]);

  useEffect(() => {

    if (preview) return;

    const interval = setInterval(
      () => {
        setCurrentTime(Date.now());
      },
      60 * 1000
    );

    return () =>
      clearInterval(interval);
  }, [preview]);

  const remainingTime =
    getRemainingTime(
      listing?.expiresAt,
      currentTime
    );


  const hideMainPhone =
    listing?.hidePhone === true;

  const {
    phoneRows,
    links: socialLinks,
  } = getContactRows(
    listing,
    hideMainPhone
  );


  const handleCopyContact = async (
    contact
  ) => {
    if (!contact) {
      return;
    }

    try {
      await navigator.clipboard.writeText(
        contact
      );

      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "Контакт скопійовано",
        showConfirmButton: false,
        timer: 1600,
        timerProgressBar: true,
        background: "rgb(var(--color-elevated))",
        color: "rgb(var(--color-primary))",
      });
    } catch (error) {
      console.error(
        "Помилка копіювання контакту:",
        error
      );
    }
  };
  useEffect(() => {

    if (preview || !listing?.id) {
      return;
    }

    const registerView = async () => {

      try {

        await registerListingView(listing.id);

      } catch (error) {

        console.error(
          "Помилка реєстрації перегляду:",
          error
        );
      }

    };

    registerView();

  }, [listing?.id, preview]);

  useEffect(() => {
    if (preview || !listing) {
      return undefined;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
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
    };
  }, [listing, onClose, preview]);

  if (!listing) {
    return null;
  }
  const getServiceIcon = (
    service,
    size = 17
  ) => {
    switch (service) {
      case "telegram":
        return (
          <FaTelegramPlane
            size={size}
          />
        );
      case "email":
        return (
          <Mail
            size={size}
            strokeWidth={2.2}
          />
        );
      case "viber":
        return (
          <FaViber
            size={size}
          />
        );

      case "whatsapp":
        return (
          <FaWhatsapp
            size={size}
          />
        );

      case "instagram":
        return (
          <Instagram
            size={size}
            strokeWidth={2}
          />
        );

      case "facebook":
        return (
          <Facebook
            size={size}
            strokeWidth={2}
          />
        );
      case "tiktok":
        return (
          <FaTiktok
            size={size}
          />
        );
      case "main":
      default:
        return (
          <Phone
            size={size}
            strokeWidth={2}
          />
        );
    }
  };
  return (
    <div
      className={
        preview
          ? "w-full"
          : "fixed inset-0 z-[100] flex items-center justify-center bg-overlay/60 p-4 backdrop-blur-sm"
      }
      onMouseDown={preview ? undefined : onClose}
      role={preview ? undefined : "presentation"}
    >
      <article
        ref={modalRef}
        className={
          preview
            ? "relative w-full overflow-hidden rounded-2xl border border-border bg-surface shadow-card"
            : "listing-modal-scroll relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-border bg-surface shadow-elevated"
        }
        onMouseDown={(event) =>
          event.stopPropagation()
        }
        role={preview ? undefined : "dialog"}
        aria-modal={preview ? undefined : true}
        aria-labelledby="listing-modal-title"
      >
        {!preview && (
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface/90 text-tertiary shadow-card backdrop-blur transition hover:bg-danger-soft hover:text-danger"
            aria-label="Закрити вікно"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        )}
        <header className="relative overflow-hidden border-b border-border bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-accent-soft/60 dark:via-surface dark:to-purple-950/30 p-6 pr-16 sm:p-8 sm:pr-20">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-200/30 dark:bg-accent/10 blur-3xl" />

          <div className="relative z-10">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand px-4 py-1.5 text-xs font-bold text-on-brand shadow-card dark:bg-accent/10 dark:text-blue-300 dark:ring-1 dark:ring-inset dark:ring-accent/40 dark:shadow-[0_0_10px_rgba(114,154,255,0.18)]">
                {listing.category || "Інше"}
              </span>

              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-tertiary">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>

                {formatDate(listing.createdAt)}
              </span>
            </div>

            <h2
              id="listing-modal-title"
              className="mt-5 max-w-full break-words text-2xl font-black leading-tight text-primary sm:text-4xl"
            >
              {listing.title}
            </h2>

            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-semibold text-secondary">
              <div className="flex items-start gap-2">
                <svg
                  className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5Z" />
                </svg>

                <span>
                  Місце:{" "} {listing.location ||
                    "Місце не вказано"}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <svg
                  className="h-5 w-5 shrink-0 text-accent"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>

                <span>
                  Кількість переглядів:{" "}
                  <span className="font-bold text-accent">
                    {listing.views ?? 0}
                  </span>
                </span>
              </div>
              {remainingTime && (
                <div className="flex items-center gap-2">
                  <svg
                    className="h-5 w-5 shrink-0 text-accent"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="9"
                    />

                    <path d="M12 7v5l3 2" />
                  </svg>


                  <div className="flex flex-col gap-1 sm:block">
                    <span className="block sm:inline">
                      Оголошення активно ще:{" "}
                    </span>

                    <span className="block whitespace-nowrap sm:inline">
                      <span className="font-bold text-accent">
                        {remainingTime.days}
                      </span>
                      {" "}д,{" "}

                      <span className="font-bold text-accent">
                        {remainingTime.hours}
                      </span>
                      {" "}г,{" "}

                      <span className="font-bold text-accent">
                        {remainingTime.minutes}
                      </span>
                      {" "}хв.
                    </span>
                  </div>

                </div>
              )}
            </div>
          </div>
        </header>

        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_280px]">
          <section>
            <h3 className="text-lg font-black text-primary">
              Опис оголошення
            </h3>

            <p className="mt-4 whitespace-pre-line break-words text-sm leading-7 text-secondary">
              {listing.description ||
                "Детальний опис оголошення не вказано."}
            </p>

            <ListingImageGallery
              images={listing.images}
              showPhotoItem={!preview && showPhotoItem}
            />
          </section>

          <aside className="h-fit rounded-2xl border border-border bg-muted p-5">
            <h3 className="text-base font-black text-primary">
              Контактна інформація
            </h3>

            <div className="mt-5 space-y-5">
              <ListingAuthor
                listing={listing}
                preview={preview}
                previewProfile={previewProfile}
              />

              <div>
                {phoneRows.length === 0 &&
                  socialLinks.length === 0 ? (
                  <p className="mt-1.5 text-xs font-semibold text-primary">
                    Не вказано
                  </p>
                ) : (
                  <div className="mt-2 space-y-3">
                    {phoneRows.length > 0 && (
                      <div>
                        <p className="mb-1.5 text-[12px] font-bold uppercase tracking-wide text-tertiary">
                          Телефон та месенджери
                        </p>

                        <div className="space-y-1.5">
                          {phoneRows.map((row) => (
                            <div
                              key={row.normalized}
                              className="rounded-xl border border-border bg-surface p-2.5"
                            >
                              <div className="flex flex-wrap items-center gap-1.5">
                                {row.services.map((service) => {
                                  const serviceLabel =
                                    service === "main"
                                      ? "Телефон"
                                      : service === "telegram"
                                        ? "Telegram"
                                        : service === "viber"
                                          ? "Viber"
                                          : "WhatsApp";

                                  return (
                                    <span
                                      key={service}
                                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface dark:bg-muted px-2 py-1.5 text-xs font-bold text-secondary"
                                    >
                                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent-soft text-accent">
                                        {getServiceIcon(
                                          service,
                                          15
                                        )}
                                      </span>

                                      <span>
                                        {serviceLabel}
                                      </span>
                                    </span>
                                  );
                                })}
                              </div>

                              <div className="mt-2 flex min-w-0 items-center gap-2 border-t border-border pt-2">
                                <span className="min-w-0 flex-1 break-all text-sm font-bold text-primary">
                                  {row.value}
                                </span>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyContact(
                                      row.value
                                    )
                                  }
                                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-accent transition hover:border-accent-border hover:bg-accent-soft"
                                  title="Скопіювати номер"
                                  aria-label="Скопіювати номер"
                                >
                                  <Copy size={15} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {socialLinks.length > 0 && (
                      <div className="border-t border-border pt-2.5">
                        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-tertiary">
                          Інші способи зв’язку
                        </p>

                        <div className="flex flex-wrap gap-1.5">
                          {socialLinks.map(
                            (contact) => {
                              const serviceData = {
                                email: {
                                  label: "Email",
                                  title: "Написати на Email",
                                  badgeClass:
                                    "border-border bg-muted text-secondary hover:border-border-strong hover:bg-hover",
                                  iconClass:
                                    "bg-slate-100 dark:bg-hover text-secondary",
                                },

                                telegram: {
                                  label: "Telegram",
                                  title: "Відкрити Telegram",
                                  badgeClass:
                                    "border-[#229ED9]/30 bg-[#229ED9]/10 text-[#168AC0] hover:border-[#229ED9]/50 hover:bg-[#229ED9]/15 dark:text-sky-300",
                                  iconClass:
                                    "bg-[#229ED9]/10 text-[#229ED9] dark:text-sky-300",
                                },

                                instagram: {
                                  label: "Instagram",
                                  title: "Відкрити Instagram",
                                  badgeClass:
                                    "border-[#E4405F]/30 bg-[#E4405F]/10 text-[#E4405F] hover:border-[#E4405F]/50 hover:bg-[#E4405F]/15 dark:text-rose-400",
                                  iconClass:
                                    "bg-[#E4405F]/10 text-[#E4405F] dark:text-rose-400",
                                },

                                tiktok: {
                                  label: "TikTok",
                                  title: "Відкрити TikTok",
                                  badgeClass:
                                    "border-border-strong bg-slate-100 dark:bg-muted text-primary hover:border-border-strong hover:bg-hover",
                                  iconClass:
                                    "bg-surface text-primary",
                                },

                                facebook: {
                                  label: "Facebook",
                                  title: "Відкрити Facebook",
                                  badgeClass:
                                    "border-[#1877F2]/30 bg-[#1877F2]/10 text-[#1877F2] hover:border-[#1877F2]/50 hover:bg-[#1877F2]/15 dark:text-blue-400 ",
                                  iconClass:
                                    "bg-[#1877F2]/10 text-[#1877F2] dark:text-blue-400",
                                },

                                whatsapp: {
                                  label: "WhatsApp",
                                  title: "Відкрити WhatsApp",
                                  badgeClass:
                                    "border-[#25D366]/30 bg-[#25D366]/10 text-[#169C46] hover:border-[#25D366]/50 hover:bg-[#25D366]/15 dark:text-green-400",
                                  iconClass:
                                    "bg-[#25D366]/10 text-[#25D366] dark:text-green-400",
                                },

                                viber: {
                                  label: "Viber",
                                  title: "Відкрити Viber",
                                  badgeClass:
                                    "border-[#7360F2]/30 bg-[#7360F2]/10 text-[#6552E8] hover:border-[#7360F2]/50 hover:bg-[#7360F2]/15 dark:text-violet-400",
                                  iconClass:
                                    "bg-[#7360F2]/10 text-[#7360F2] dark:text-violet-400",
                                },
                              };

                              const currentService =
                                serviceData[
                                contact.service
                                ];

                              if (
                                !currentService
                              ) {
                                return null;
                              }

                              return (
                                <a
                                  key={
                                    contact.key
                                  }
                                  href={
                                    contact.href ||
                                    getSafeUrl(
                                      contact.value
                                    )
                                  }
                                  target={
                                    contact.service ===
                                      "email"
                                      ? undefined
                                      : "_blank"
                                  }
                                  rel={
                                    contact.service ===
                                      "email"
                                      ? undefined
                                      : "noopener noreferrer"
                                  }
                                  title={
                                    currentService.title
                                  }
                                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-bold transition ${currentService.badgeClass}`}
                                >
                                  <span
                                    className={`flex h-6 w-6 items-center justify-center rounded-md ${currentService.iconClass}`}
                                  >
                                    {getServiceIcon(
                                      contact.service,
                                      15
                                    )}
                                  </span>

                                  <span>
                                    {
                                      currentService.label
                                    }
                                  </span>
                                </a>
                              );
                            }
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Додаткові посилання */}
              {Array.isArray(listing.additionalLinks) &&
                listing.additionalLinks.length > 0 && (
                  <div className="border-t border-border pt-4">
                    <ListingAdditionalLinksDisplay
                      links={listing.additionalLinks}
                    />
                  </div>
                )}

              {authorUid && currentUser?.uid !== authorUid && (
                <button
                  type="button"
                  onClick={handleOpenChat}
                  disabled={authUnavailable}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3.5 text-sm font-bold text-on-brand shadow-card transition hover:bg-brand-hover active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
                >
                  <MessageCircle size={18} />
                  Написати автору
                </button>
              )}
            </div>
          </aside>
        </div>
        {!preview && (

          <RelatedListings
            listing={listing}
            localCandidates={relatedCandidates}
            onSelect={onSelectRelated}
          />

        )}
      </article>
    </div>
  );
};

export default ListingDetailsModal;