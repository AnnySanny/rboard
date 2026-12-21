import {
    Info,
    Settings,
    PauseCircle,
    PlayCircle,
    Unlink,
    RotateCcw,
    Trash2,
    Eye,
    EyeOff,
} from "lucide-react";


const ActionButton = ({
    Icon,
    title,
    onClick,
    disabled = false,
    color,
    mobile,
}) => (

    <button
        type="button"
        title={title}
        aria-label={title}
        onClick={onClick}
        disabled={disabled}
        className={`flex h-9 shrink-0 items-center justify-center
            rounded-lg border transition
            disabled:cursor-not-allowed disabled:opacity-40
            ${mobile ? "w-full" : "w-9"}
            ${color}`}
    >
        <Icon size={17} strokeWidth={1.8} />
    </button>

);


const AdminPartnerActions = ({
    partner,
    onDetails,
    mobile = false,
    onChangePartnership,
    onPausePartnership,
    onSettings,
    onDeletePartner,
    onTogglePublicVisibility,
}) => {

    const isPaused =
        partner.statusKey === "paused";

    const isTerminated =
        partner.statusKey === "terminated";

    return (

        <div className={
            mobile
                ? "grid grid-cols-6 gap-2"
                : "flex items-center justify-end gap-1.5"
        }>

            {/* Деталі */}

            <ActionButton
                Icon={Info}
                title="Деталі партнерства"
                onClick={() => onDetails(partner)}
                mobile={mobile}
                color="border-accent-border bg-accent-soft text-accent hover:bg-accent/20"
            />


            {/* Налаштування */}

            <ActionButton
                Icon={Settings}
                title="Налаштування партнерства"
                mobile={mobile}
                disabled={!onSettings}
                onClick={() => onSettings(partner)}
                color="border-border bg-muted text-secondary hover:border-accent-border hover:bg-accent-soft hover:text-accent"
            />
            <ActionButton
                Icon={
                    partner.hiddenFromPublicPartners
                        ? Eye
                        : EyeOff
                }
                title={
                    partner.hiddenFromPublicPartners
                        ? "Показати на сторінці партнерів"
                        : "Приховати зі сторінки партнерів"
                }
                mobile={mobile}
                disabled={!onTogglePublicVisibility}
                onClick={() => onTogglePublicVisibility(partner)}
                color={
                    partner.hiddenFromPublicPartners
                        ? "border-warning-border bg-warning-soft text-warning"
                        : "border-border bg-muted text-secondary hover:border-accent-border hover:text-accent"
                }
            />
            {/* Пауза */}

            <ActionButton
                Icon={isPaused ? PlayCircle : PauseCircle}
                title={
                    isPaused
                        ? "Зняти паузу партнерства"
                        : "Призупинити партнерство"
                }
                mobile={mobile}
                disabled={
                    !onPausePartnership ||
                    !["active", "paused"].includes(
                        partner.statusKey
                    )
                }
                onClick={() => onPausePartnership(partner)}
                color={
                    isPaused
                        ? "border-success-border bg-success-soft text-success hover:bg-success/15"
                        : "border-warning-border bg-warning-soft text-warning hover:bg-warning/15"
                }
            />


            {/* Розрив або відновлення */}

            <ActionButton
                Icon={
                    isTerminated
                        ? RotateCcw
                        : Unlink
                }
                title={
                    isTerminated
                        ? "Відновити партнерство "
                        : "Розірвати партнерство "
                }
                mobile={mobile}
                disabled={
                    !onChangePartnership ||
                    !["active", "paused", "terminated"].includes(
                        partner.statusKey
                    )
                }
                onClick={() => onChangePartnership(partner)}
                color={
                    isTerminated
                        ? "border-success-border bg-success-soft text-success"
                        : "border-danger-border bg-danger-soft text-danger"
                }
            />
            {/* Видалення зі списку партнерів */}

            <ActionButton
                Icon={Trash2}
                title={
                    isTerminated
                        ? "Видалити зі списку партнерів"
                        : "Спочатку розірвіть партнерство"
                }
                mobile={mobile}
                disabled={
                    !onDeletePartner ||
                    !isTerminated
                }
                onClick={() => onDeletePartner(partner)}
                color="border-danger-border bg-danger-soft text-danger hover:border-danger hover:bg-danger/15"
            />
        </div>

    );
};

export default AdminPartnerActions;