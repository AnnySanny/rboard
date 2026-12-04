import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../firebase";
import { useContest } from "../../context/ContestContext";
const Footer = () => {
  const {
    canCollectBoots,
    hasFound,
    claimItem,
    claimingBootId,
  } = useContest();
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });

    return unsubscribe;
  }, []);

  return (
    <footer
      id="contacts"
      className="mt-16 border-t border-slate-200 bg-white"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-lg font-black text-slate-950">
            RBoard
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Локальна дошка оголошень для Рахова.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm text-slate-500">
          <Link
            to="/"
            className="transition hover:text-blue-600"
          >
            Оголошення
          </Link>

          <Link
            to="/about"
            className="transition hover:text-blue-600"
          >
            Про сервіс
          </Link>
          <Link
            to="/partners"
            className="transition hover:text-blue-600"
          >
            Партнери
          </Link>
          <Link
            to="/rules"
            className="transition hover:text-blue-600"
          >
            Правила
          </Link>
          <Link
            to="/contacts"
            className="transition hover:text-blue-600"
          >
            Контакти
          </Link>
          <Link
            to="/help"
            className="transition hover:text-blue-600"
          >
            Допомога
          </Link>
          <a
            href="mailto:rakhivboardinfo@gmail.com"
            className="transition hover:text-blue-600"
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

      <div className="border-t border-slate-100">
        <div className="mx-auto max-w-6xl px-4 py-4 text-center text-xs text-slate-400 sm:px-6">
          © {new Date().getFullYear()} RBoard.{" "}


          {!authLoading && !currentUser ? (
            <Link
              to="/admin-login"
              className="transition hover:text-blue-600"
            >
              Усі права захищені.
            </Link>
          ) : (
            <span>Усі права захищені.</span>
          )}

        </div>
      </div>
    </footer>
  );
};

export default Footer;