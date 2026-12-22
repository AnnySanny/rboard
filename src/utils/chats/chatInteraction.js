import Swal from "sweetalert2";

export const showChatSafetyWarning = async () => {
    const result = await Swal.fire({
        background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
        width: 480,
        padding: "28px 24px 24px",
        showClass: {
            popup: "swal2-show",
        },
        hideClass: {
            popup: "swal2-hide",
        },
        customClass: {
            popup: "rounded-3xl",
            actions: "w-full gap-3 mt-5",
            confirmButton: "rounded-xl",
            cancelButton: "rounded-xl",
        },
        html: `
      <div style="font-family:inherit;text-align:left">

        <div style="
          display:flex;
          justify-content:center;
          margin-bottom:16px;
        ">
          <div style="
            display:flex;
            align-items:center;
            justify-content:center;
            width:54px;
            height:54px;
            border-radius:17px;
            background:rgb(var(--color-accent-soft));
            color:rgb(var(--color-accent));
          ">
            <svg
              width="27"
              height="27"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>
              <path d="m9 12 2 2 4-4"/>
            </svg>
          </div>
        </div>

        <h2 style="
          margin:0;
          color:rgb(var(--color-primary));
          font-size:21px;
          font-weight:750;
          letter-spacing:-0.5px;
          text-align:center;
        ">
          Безпечне спілкування
        </h2>

        <p style="
          margin:9px auto 22px;
          max-width:350px;
          text-align:center;
          font-size:13px;
          line-height:1.65;
          color:rgb(var(--color-tertiary));
        ">
          Перед початком листування ознайомтеся
          з кількома простими правилами RBoard.
        </p>

        <div style="
          padding:5px 15px;
          border:1px solid rgb(var(--color-border));
          border-radius:16px;
          background:rgb(var(--color-muted));
        ">

          <div style="
            display:flex;
            align-items:flex-start;
            gap:12px;
            padding:14px 0;
          ">
            <span style="
              display:flex;
              align-items:center;
              justify-content:center;
              flex-shrink:0;
              width:25px;
              height:25px;
              border-radius:9px;
              background:rgb(var(--color-accent) / 0.15);
              color:rgb(var(--color-accent));
              font-size:12px;
              font-weight:700;
            ">1</span>

            <div>
              <div style="
                font-size:13px;
                font-weight:700;
                color:rgb(var(--color-primary));
              ">
                Спілкуйтеся за темою
              </div>

              <p style="
                margin:4px 0 0;
                font-size:12px;
                line-height:1.6;
                color:rgb(var(--color-tertiary));
              ">
                Використовуйте чат для обговорення
                оголошень та пов'язаних із ними питань.
              </p>
            </div>
          </div>

          <div style="
            height:1px;
            background:rgb(var(--color-border));
          "></div>

          <div style="
            display:flex;
            align-items:flex-start;
            gap:12px;
            padding:14px 0;
          ">
            <span style="
              display:flex;
              align-items:center;
              justify-content:center;
              flex-shrink:0;
              width:25px;
              height:25px;
              border-radius:9px;
              background:rgb(var(--color-accent) / 0.15);
              color:rgb(var(--color-accent));
              font-size:12px;
              font-weight:700;
            ">2</span>

            <div>
              <div style="
                font-size:13px;
                font-weight:700;
                color:rgb(var(--color-primary));
              ">
                Бережіть особисті дані
              </div>

              <p style="
                margin:4px 0 0;
                font-size:12px;
                line-height:1.6;
                color:rgb(var(--color-tertiary));
              ">
                Не передавайте паролі, коди підтвердження
                та конфіденційні платіжні дані.
              </p>
            </div>
          </div>

          <div style="
            height:1px;
            background:rgb(var(--color-border));
          "></div>

          <div style="
            display:flex;
            align-items:flex-start;
            gap:12px;
            padding:14px 0;
          ">
            <span style="
              display:flex;
              align-items:center;
              justify-content:center;
              flex-shrink:0;
              width:25px;
              height:25px;
              border-radius:9px;
              background:rgb(var(--color-accent) / 0.15);
              color:rgb(var(--color-accent));
              font-size:12px;
              font-weight:700;
            ">3</span>

            <div>
              <div style="
                font-size:13px;
                font-weight:700;
                color:rgb(var(--color-primary));
              ">
                Поважайте співрозмовника
              </div>

              <p style="
                margin:4px 0 0;
                font-size:12px;
                line-height:1.6;
                color:rgb(var(--color-tertiary));
              ">
                Дотримуйтеся ввічливості та
                <a
                  href="/rules"
                  target="_blank"
                  rel="noopener noreferrer"
                  style="
                    color:rgb(var(--color-accent));
                    font-weight:600;
                    text-decoration:none;
                  "
                >правил RBoard</a>.
              </p>
            </div>
          </div>
        </div>

        <div style="margin-top:19px">

          <label style="
            display:flex;
            align-items:center;
            gap:12px;
            min-height:46px;
            padding:11px 13px;
            border:1px solid rgb(var(--color-accent-border));
            border-radius:12px;
            background:rgb(var(--color-accent-soft));
            cursor:pointer;
          ">
            <input
              type="checkbox"
              id="chatSafetyAccepted"
              style="
                width:17px;
                height:17px;
                flex-shrink:0;
                margin:0;
                accent-color:rgb(var(--color-brand));
                cursor:pointer;
              "
            />

            <span style="
              font-size:13px;
              font-weight:650;
              color:rgb(var(--color-accent));
            ">
              Я ознайомився з правилами
            </span>
          </label>

          <label style="
            display:flex;
            align-items:center;
            gap:12px;
            min-height:42px;
            padding:10px 13px;
            margin-top:7px;
            border-radius:12px;
            cursor:pointer;
          ">
            <input
              type="checkbox"
              id="chatSafetyRemember"
              style="
                width:17px;
                height:17px;
                flex-shrink:0;
                margin:0;
                accent-color:rgb(var(--color-brand));
                cursor:pointer;
              "
            />

            <span style="
              font-size:12px;
              color:rgb(var(--color-tertiary));
            ">
              Більше не показувати це попередження
            </span>
          </label>

          <p
            id="chatSafetyError"
            style="
              display:none;
              margin:8px 0 0;
              padding-left:4px;
              font-size:12px;
              color:rgb(var(--color-danger));
            "
          >
            Спочатку підтвердьте ознайомлення з правилами.
          </p>
        </div>
      </div>
    `,
        showCancelButton: true,
        confirmButtonText: "Продовжити",
        cancelButtonText: "Скасувати",
        confirmButtonColor: "#2563eb",
        cancelButtonColor: "rgb(var(--color-muted))",
        reverseButtons: true,
        focusConfirm: false,
        buttonsStyling: true,
        didOpen: (popup) => {
            const confirmButton = popup.querySelector(
                ".swal2-confirm"
            );

            const cancelButton = popup.querySelector(
                ".swal2-cancel"
            );

            if (confirmButton) {
                Object.assign(confirmButton.style, {
                    borderRadius: "12px",
                    padding: "12px 24px",
                    fontSize: "13px",
                    fontWeight: "650",
                    boxShadow: "none",
                });
            }

            if (cancelButton) {
                Object.assign(cancelButton.style, {
                    borderRadius: "12px",
                    padding: "12px 24px",
                    fontSize: "13px",
                    fontWeight: "650",
                    color: "rgb(var(--color-secondary))",
                    boxShadow: "none",
                });
            }

            const accepted = popup.querySelector(
                "#chatSafetyAccepted"
            );

            const errorElement = popup.querySelector(
                "#chatSafetyError"
            );

            accepted?.addEventListener("change", () => {
                if (errorElement) {
                    errorElement.style.display = "none";
                }
            });
        },
        preConfirm: () => {
            const accepted = document.getElementById(
                "chatSafetyAccepted"
            )?.checked;

            const remember = document.getElementById(
                "chatSafetyRemember"
            )?.checked;

            if (!accepted) {
                const errorElement = document.getElementById(
                    "chatSafetyError"
                );

                if (errorElement) {
                    errorElement.style.display = "block";
                }

                return false;
            }

            return { remember: Boolean(remember) };
        },
    });

    return result.isConfirmed ? result.value : null;
};

    export const notifyChatMessage = async (sentMessage, sender) => {
        try {
            const idToken = await sender.getIdToken();

            const response = await fetch(
                "/.netlify/functions/notify-chat-message",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${idToken}`,
                    },

                    body: JSON.stringify({
                        chatId: sentMessage.chatId,
                        messageId: sentMessage.messageId,
                    }),

                    keepalive: true,
                }
            );

            if (!response.ok) {
                throw new Error(
                    `Telegram notification HTTP ${response.status}`
                );
            }

            const result = await response.json();

            if (!result.success) {
                throw new Error(
                    result.error || "Помилка Telegram-сповіщення"
                );
            }

        } catch (notificationError) {
            console.warn(
                "Telegram-сповіщення не надіслано:",
                notificationError
            );
        }
    };