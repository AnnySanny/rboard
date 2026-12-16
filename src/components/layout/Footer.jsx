
import { Link, useNavigate } from "react-router-dom";

import { useCurrentUser } from "../../context/CurrentUserContext";
import { useContest } from "../../context/ContestContext";
const Footer = () => {
  const navigate = useNavigate();


  const {
    canCollectBoots,
    hasFound,
    claimItem,
    claimingBootId,
  } = useContest();

  const { status } = useCurrentUser();

  return (
    <footer
      id="contacts"
      className="mt-16 border-t border-border bg-surface"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-lg font-black text-primary">
            RBoard
          </p>

          <p className="mt-1 text-sm text-tertiary">
            Локальна дошка оголошень для Рахова.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm text-tertiary">
          <Link
            to="/"
            className="transition hover:text-accent"
          >
            Оголошення
          </Link>

          <Link
            to="/about"
            className="transition hover:text-accent"
          >
            Про сервіс
          </Link>
          <Link
            to="/partners"
            className="transition hover:text-accent"
          >
            Партнери
          </Link>
          <Link
            to="/rules"
            className="transition hover:text-accent"
          >
            Правила
          </Link>
          <Link
            to="/contacts"
            className="transition hover:text-accent"
          >
            Контакти
          </Link>
          <Link
            to="/help"
            className="transition hover:text-accent"
          >
            Допомога
          </Link>
          <a
            href="mailto:rakhivboardinfo@gmail.com"
            className="transition hover:text-accent"
          >
            rakhivboardinfo@gmail.com
          </a>
          {canCollectBoots && !hasFound("m8k4s2p9v7") && (
            <button
              type="button"
              disabled={Boolean(claimingBootId)}
              onClick={() => claimItem("m8k4s2p9v7")}
              aria-label="Забрати чобіток"
              className="h-7 w-7 shrink-0 cursor-pointer transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-8 sm:w-8"
            >
              <img
                src="/images/contest-boot.png"
                alt=""
                draggable={false}
                className="h-full w-full object-contain drop-shadow-md"
              />
            </button>
          )}
        </div>
      </div>

      <div className="border-t border-slate-100 dark:border-border">
        <div className="mx-auto max-w-6xl px-4 py-4 text-center text-xs text-tertiary dark:text-tertiary sm:px-6">
          © {new Date().getFullYear()} RBoard.{" "}


          {status === "guest" ? (
            <button
              type="button"
              onClick={() => navigate("/admin-login")}
              className="cursor-pointer border-0 bg-transparent p-0 text-inherit transition hover:text-accent"
            >
              Усі права захищені.
            </button>
          ) : (
            <span>Усі права захищені.</span>
          )}

        </div>
      </div>
    </footer>
  );
};

export default Footer;