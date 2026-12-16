
import { useEffect, useState } from "react";
import { Link, useLocation, } from "react-router-dom";
import {
  getCachedListingAuthor,
} from "../../../utils/cache/listingDetailsCache";
import {
  UserRound,
  ChevronRight,
  LoaderCircle,
} from "lucide-react";



export default function ListingAuthor({
    listing,
    preview = false,
    previewProfile = null,
}) {

    const authorUid = preview
        ? null
        : listing?.author?.uid || null;


  const location = useLocation();

  const isAdminPage =
    location.pathname === "/dashboard" ||
    location.pathname.startsWith("/dashboard/");

  const profileUrl = isAdminPage
    ? `/dashboard/users/${encodeURIComponent(authorUid)}`
    : `/user/${encodeURIComponent(authorUid)}`;

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!authorUid) {
      setProfile(null);
      setLoading(false);
      return;
    }

    let active = true;

    const loadProfile = async () => {
      setLoading(true);
      setProfile(null);

      try {
        const profileData = await getCachedListingAuthor(
          authorUid
        );

        if (!active) return;

        setProfile(profileData);
      } catch (error) {
        console.error(
          "Помилка завантаження автора:",
          error
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, [authorUid]);

const displayedProfile = preview
    ? previewProfile
    : profile;

const authorName =
    displayedProfile?.login ||
    listing?.authorName ||
    "Користувач RBoard";

const authorAvatar =
    displayedProfile?.avatarUrl || null;

  const content = (
    <>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-blue-100 dark:border-accent-border bg-accent-soft sm:h-12 sm:w-12">
        {authorAvatar ? (
          <img
            src={authorAvatar}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <UserRound
            className="h-5 w-5 text-accent sm:h-6 sm:w-6"
          />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-medium text-tertiary">
          Автор оголошення
        </span>

        <span className="mt-0.5 block truncate text-sm font-semibold text-primary">
          {authorName}
        </span>
      </span>

      {loading ? (
        <LoaderCircle
          size={17}
          className="shrink-0 animate-spin text-accent"
        />
      ) : authorUid ? (
        <ChevronRight
          size={18}
          className="shrink-0 text-tertiary transition group-hover:translate-x-0.5 group-hover:text-accent"
        />
      ) : null}
    </>
  );

  if (!authorUid) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
        {content}
      </div>
    );
  }

  return (
    <Link
      to={profileUrl}
      title={`Переглянути профіль: ${authorName}`}
      className="group flex items-center gap-3 rounded-xl border border-border bg-surface p-3 transition duration-200 hover:border-accent-border hover:bg-accent-soft/50 hover:shadow-card"
    >
      {content}
    </Link>
  );
}
