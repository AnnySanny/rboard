import { useState } from "react";

const ProfileBio = ({
    bio,
    limit = 150,
    className = "",
}) => {
    const [expanded, setExpanded] = useState(false);

    const text = bio?.trim() || "";

    if (!text) return null;

    const isLong = text.length > limit;

    const sliced = text.slice(0, limit);
    const lastSpace = sliced.lastIndexOf(" ");

    const shortText =
        lastSpace > limit * 0.7
            ? sliced.slice(0, lastSpace)
            : sliced;

    return (
        <p className={`whitespace-pre-wrap break-words text-sm leading-relaxed text-secondary ${className}`}>

            {expanded || !isLong
                ? text
                : `${shortText}…`}

            {isLong && (
                <>
                    {" "}
                    <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => setExpanded((previous) => !previous)}
                        className="inline font-semibold text-accent transition hover:underline"
                    >
                        {expanded ? "Згорнути" : "Більше"}
                    </button>
                </>
            )}

        </p>
    );
};

export default ProfileBio;