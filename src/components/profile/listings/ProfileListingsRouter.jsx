import ProfileListings from "../listings/ProfileListings";

import RealEstateProfileListings from "../listings/partnerListings/RealEstateProfileListings";

import ProductProfileListings from "../listings/partnerListings/ProductProfileListings";

const partnerComponents = {
    real_estate: RealEstateProfileListings,
    retail: ProductProfileListings,
};

export default function ProfileListingsRouter({
    profileUid,
    isPartner,
    partnerType,
}) {
    if (!isPartner) {
        return (
            <ProfileListings
                profileUid={profileUid}
            />
        );
    }
    if (partnerType === "web_development") {
        return (
            <ProfileListings
                profileUid={profileUid}
                excludePartnerListings
                hideWhenEmpty
            />
        );
    }
    const Component = partnerComponents[partnerType];

    return (
        <div className="space-y-5">

            <ProfileListings
                profileUid={profileUid}
                excludePartnerListings
                hideWhenEmpty
            />

            {Component ? (
                <Component
                    key={profileUid}
                    profileUid={profileUid}
                />
            ) : (
                <section className="rounded-3xl border border-border bg-surface p-6 text-center shadow-card">

                    <p className="text-sm font-semibold text-secondary">
                        Партнерські оголошення
                    </p>

                    <p className="mt-2 text-xs text-tertiary">
                        Для цієї спеціалізації каталог
                        поки не налаштовано.
                    </p>

                </section>
            )}

        </div>
    );
}