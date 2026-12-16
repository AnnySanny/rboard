const Skeleton = ({
    className = "",
}) => {
    return (
        <div
            aria-hidden="true"
            className={`
                bg-hover
                motion-safe:animate-pulse
                ${className}
            `}
        />
    );
};

export default Skeleton;