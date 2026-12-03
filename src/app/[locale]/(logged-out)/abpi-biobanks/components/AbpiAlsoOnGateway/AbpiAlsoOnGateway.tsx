import { tokens } from "@hdruk/ui/theme";
import { useTranslations } from "next-intl";
import Link from "@/components/Link";
import { OpenInNewIcon } from "@/consts/icons";
import { RouteName } from "@/consts/routeName";

interface AbpiAlsoOnGatewayProps {
    links: { id: number; title: string | null }[];
}

const TRANSLATION_PATH = "pages.abpiBiobanks.card";

const pillSx = {
    display: "inline-block",
    px: 1.5,
    py: 0.25,
    borderRadius: 4,
    bgcolor: tokens.brand.primary,
    color: "white",
    fontSize: 14,
    fontWeight: 600,
    textDecoration: "none",
    whiteSpace: "nowrap",
    "&:hover, &:focus-visible": {
        bgcolor: tokens.brand.primaryHovered,
        color: "white",
    },
};

/**
 * The Gateway datasets an ABPI entry is also on, as pills beside its title
 * on the result card.
 */
const AbpiAlsoOnGateway = ({ links }: AbpiAlsoOnGatewayProps) => {
    const t = useTranslations(TRANSLATION_PATH);

    if (!links.length) {
        return null;
    }

    return (
        <>
            {links.map(link => (
                <Link
                    key={link.id}
                    href={`/${RouteName.DATASET_ITEM}/${link.id}`}
                    aria-label={
                        link.title
                            ? `${t("alsoOnGateway")}: ${link.title}`
                            : t("alsoOnGateway")
                    }
                    sx={pillSx}>
                    {t("alsoOnGateway")}
                    <OpenInNewIcon
                        aria-hidden
                        sx={{ fontSize: 14, ml: 0.75, verticalAlign: "-2px" }}
                    />
                </Link>
            ))}
        </>
    );
};

export default AbpiAlsoOnGateway;
