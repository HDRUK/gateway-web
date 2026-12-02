import { get } from "lodash";
import { useTranslations } from "next-intl";
import { VersionItem } from "@/interfaces/Dataset";
import BoxContainer from "@/components/BoxContainer";
import DatasetStatCard, {
    DatasetStatCardProps,
} from "@/components/DatasetStatCard/DatasetStatCard";
import {
    formatYearStat,
    formatTextDelimiter,
    parseLeadTime,
    splitStringList,
} from "@/utils/dataset";
import { isValidUrl } from "@/utils/isValidUrl";
import { truncateUrl } from "@/utils/truncateUrl";

const TRANSLATION_PATH = "pages.dataset.components.DatasetStats";

interface DatasetStatsProps {
    data: Partial<VersionItem>;
    /**
     * Maps a stat's scroll target onto the anchor to scroll to instead. The
     * production page's own anchors are used for any target not listed; the
     * GWDM page maps them onto its schema-derived sections. A plain object
     * rather than a function so it can cross the server/client boundary.
     */
    scrollTargets?: Record<string, string>;
}

const DatasetStats = ({ data, scrollTargets }: DatasetStatsProps) => {
    const t = useTranslations(TRANSLATION_PATH);
    const resolveScrollTarget = (target: string) =>
        scrollTargets?.[target] ?? target;

    const spatialCoverage = get(data, "metadata.metadata.coverage.spatial");
    // Only a positive size is reported: the Gateway stores -1 for "not
    // reported", and TRASER fills a missing GWDM 2.3 size with 0. Matches
    // getPopulationSize on the search cards.
    const populationSize = get(
        data,
        "metadata.metadata.summary.populationSize"
    );
    const populationStat =
        Number(populationSize) > 0
            ? String(formatTextDelimiter(populationSize as unknown as string))
            : "";
    const yearsStat = formatYearStat(
        get(data, "metadata.metadata.provenance.temporal.startDate"),
        get(data, "metadata.metadata.provenance.temporal.endDate")
    );
    const tissueStat = get(data, "metadata.metadata.coverage.materialType");
    let coverage = spatialCoverage
        ? Array.from(new Set(splitStringList(spatialCoverage)))
        : "";

    if (Array.isArray(coverage) && isValidUrl(coverage[0])) {
        coverage = truncateUrl(coverage[0], 15);
    }

    const coverageStat = coverage;
    const leadTimeStat = parseLeadTime(
        get(data, "metadata.metadata.accessibility.access.deliveryLeadTime") ||
            ""
    )?.[0];

    const formattedStats: DatasetStatCardProps[] = [
        {
            title: t("populationTitle"),
            noStatText: t("notReported"),
            stat: populationStat,
            unit: t("populationUnit"),
            iconSrc: "/images/dataset/bar-chart.svg",
            largeStatText: true,
            targetScroll: resolveScrollTarget("anchor-Documentation"),
            enableScroll: !!populationStat,
        },
        {
            title: t("yearTitle"),
            stat: yearsStat,
            iconSrc: "/images/dataset/calendar.svg",
            largeStatText: true,
            targetScroll: resolveScrollTarget("anchor-Coverage"),
            enableScroll: !!yearsStat,
        },
        {
            title: t("associatedTissuesTitle"),
            noStatText: t("notReported"),
            stat: tissueStat ?? "",
            iconSrc: "/images/dataset/lungs.svg",
            targetScroll: resolveScrollTarget("anchor-Provenance"),
            enableScroll: !!tissueStat,
        },
        {
            title: t("geographicCoverageTitle"),
            noStatText: t("notReported"),
            stat: coverageStat,
            iconSrc: "/images/dataset/map.svg",
            targetScroll: resolveScrollTarget("anchor-Coverage"),
            enableScroll: !!coverageStat,
        },
        {
            title: t("leadTimeTitle"),
            noStatText: t("dataOnly"),
            stat: leadTimeStat,
            unit: `${
                parseLeadTime(
                    get(
                        data,
                        "metadata.metadata.accessibility.access.deliveryLeadTime"
                    ) || ""
                )?.[1]
            }`,
            iconSrc: "/images/dataset/clock-white.svg",
            targetScroll: resolveScrollTarget("anchor-DataAccessRequest"),
            enableScroll: !!leadTimeStat,
        },
    ];

    return (
        <BoxContainer
            sx={{
                gridTemplateColumns: "repeat(5, 1fr)",
                gap: {
                    xs: 1,
                    sm: 2,
                },
                display: { xs: "flex", lg: "grid" },
                overflowX: { xs: "scroll", lg: "inherit" },
                p: { xs: 1, lg: 0 },
                scrollSnapType: "x mandatory",
                "&::-webkit-scrollbar": { display: "none" },
            }}>
            {formattedStats.map(datasetStat => (
                <DatasetStatCard
                    key={datasetStat.title}
                    title={datasetStat.title}
                    stat={datasetStat.stat}
                    noStatText={datasetStat.noStatText}
                    largeStatText={!!datasetStat.largeStatText}
                    unit={datasetStat.unit}
                    iconSrc={datasetStat.iconSrc}
                    targetScroll={datasetStat.targetScroll}
                    enableScroll={datasetStat.enableScroll}
                />
            ))}
        </BoxContainer>
    );
};

export default DatasetStats;
