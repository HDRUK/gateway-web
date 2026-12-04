"use client";

import { FormEvent, useState } from "react";
import { Button } from "@hdruk/ui";
import { tokens } from "@hdruk/ui/theme";
import {
    Checkbox,
    FormControlLabel,
    FormGroup,
    List,
    MenuItem,
    TextField,
} from "@mui/material";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FileExport } from "@/interfaces/FileExport";
import {
    SearchAggregationData,
    SearchResultDataset,
} from "@/interfaces/Search";
import Box from "@/components/Box";
import Container from "@/components/Container";
import Link from "@/components/Link";
import Pagination from "@/components/Pagination";
import Typography from "@/components/Typography";
import usePost from "@/hooks/usePost";
import usePostSwr from "@/hooks/usePostSwr";
import notificationService from "@/services/notification";
import apis from "@/config/apis";
import { sortByOptionsDataset } from "@/config/forms/search";
import { DownloadIcon } from "@/consts/icons";
import { HDRUK_SOURCE_VALUE } from "@/consts/search";
import { downloadFile } from "@/utils/download";
import ResultCard from "../../../search/components/ResultCard";
import { abpiCardFacts } from "../../utils/abpiCardFacts";
import {
    ABPI_FILTERS,
    ABPI_PER_PAGE,
    AbpiFilter,
    getAbpiExportBody,
    getAbpiSearchBody,
    parseAbpiParams,
    withFilterToggled,
} from "../../utils/abpiSearch";
import AbpiAlsoOnGateway from "../AbpiAlsoOnGateway";
import AbpiCardDetails from "../AbpiCardDetails";

const TRANSLATION_PATH = "pages.abpiBiobanks";

type Buckets = { key: string; doc_count: number }[];

const AbpiBiobanks = () => {
    const t = useTranslations(TRANSLATION_PATH);
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const params = parseAbpiParams(
        new URLSearchParams(searchParams?.toString() ?? "")
    );
    const [queryInput, setQueryInput] = useState(params.query);
    const [shownQuery, setShownQuery] = useState(params.query);
    const [isDownloading, setIsDownloading] = useState(false);

    // Keep the box in step when the URL's query changes (back/forward).
    if (shownQuery !== params.query) {
        setShownQuery(params.query);
        setQueryInput(params.query);
    }

    const { data, isLoading } = usePostSwr<SearchAggregationData>(
        apis.searchV2AggregationUrl,
        getAbpiSearchBody(params),
        { keepPreviousData: true, revalidateOnMount: true }
    );

    const submitDownload = usePost(`${apis.searchV2Url}/datasets/export`, {
        successNotificationsOn: false,
    });

    const result = data?.results?.[HDRUK_SOURCE_VALUE];
    const hits = (result?.hits ?? []) as SearchResultDataset[];
    const total = result?.total ?? 0;
    const aggregations = (
        Array.isArray(result?.aggregations) ? {} : result?.aggregations ?? {}
    ) as Record<string, { buckets?: Buckets } | undefined>;

    const navigate = (next: URLSearchParams) => {
        const query = next.toString();
        router.push(query ? `${pathname}?${query}` : `${pathname}`);
    };

    const current = () => new URLSearchParams(searchParams?.toString() ?? "");

    const setParam = (key: string, value?: string) => {
        const next = current();
        if (value) {
            next.set(key, value);
        } else {
            next.delete(key);
        }
        if (key !== "page") {
            next.delete("page");
        }
        navigate(next);
    };

    const onSearch = (event: FormEvent) => {
        event.preventDefault();
        setParam("query", queryInput.trim() || undefined);
    };

    const onToggle = (key: AbpiFilter, value: string) =>
        navigate(withFilterToggled(current(), key, value));

    const onClearAll = () => {
        const next = current();
        ABPI_FILTERS.forEach(key => next.delete(key));
        next.delete("page");
        navigate(next);
    };

    const onDownload = async () => {
        setIsDownloading(true);
        const csv = await submitDownload(getAbpiExportBody(params));
        if (csv) {
            notificationService.apiSuccess(t("downloadStarted"));
            downloadFile({
                content: csv,
                type: "text/csv",
                filename: "abpi-biobanks.csv",
            } as FileExport);
        }
        setIsDownloading(false);
    };

    return (
        <Box component="main" sx={{ p: 0 }}>
            <Container sx={{ py: 3 }}>
                <Typography variant="body2" sx={{ mb: 2 }}>
                    <Link href="/">{t("breadcrumbHome")}</Link> / {t("title")}
                </Typography>
                <Typography variant="h1" sx={{ mb: 1 }}>
                    {t("title")}
                </Typography>
                <Box
                    sx={{
                        p: 0,
                        mt: 2,
                        mb: 3,
                        display: "grid",
                        gap: { xs: 2, md: 4 },
                        gridTemplateColumns: { xs: "1fr", md: "1fr auto" },
                        alignItems: "start",
                    }}>
                    <Box sx={{ p: 0 }}>
                        <Typography variant="h2" sx={{ mb: 1 }}>
                            {t("intro.heading")}
                        </Typography>
                        <Typography sx={{ mb: 1 }}>
                            {t("intro.purpose")}
                        </Typography>
                        <Typography sx={{ mb: 2 }}>
                            {t("intro.report")}
                        </Typography>
                        <Typography variant="h2" sx={{ mb: 1 }}>
                            {t("about.heading")}
                        </Typography>
                        <Typography sx={{ mb: 1 }}>
                            {t("about.scope")}
                        </Typography>
                        <Typography>{t("about.limitations")}</Typography>
                    </Box>
                    {/* The supplied logo is white-only, so it needs a dark tile. */}
                    <Box
                        sx={{
                            order: { xs: -1, md: 0 },
                            justifySelf: "start",
                            p: { xs: 2, md: 3 },
                            borderRadius: 2,
                            backgroundColor: tokens.text.primaryDefault,
                            lineHeight: 0,
                        }}>
                        <Box sx={{ p: 0, width: { xs: 140, md: 200 } }}>
                            <Image
                                src="/images/logos/abpi-white.png"
                                width={1010}
                                height={610}
                                alt={t("logoAlt")}
                                sizes="200px"
                                style={{ width: "100%", height: "auto" }}
                            />
                        </Box>
                    </Box>
                </Box>

                <Box
                    component="form"
                    role="search"
                    onSubmit={onSearch}
                    sx={{ p: 0, display: "flex", gap: 1, maxWidth: 980 }}>
                    <TextField
                        type="search"
                        fullWidth
                        size="small"
                        value={queryInput}
                        onChange={event => setQueryInput(event.target.value)}
                        placeholder={t("searchPlaceholder")}
                        inputProps={{ "aria-label": t("searchLabel") }}
                    />
                    <Button type="submit">{t("search")}</Button>
                </Box>
                <Typography variant="body2" sx={{ mt: 1 }}>
                    {t("searchHint")}
                </Typography>
                <Typography variant="body2">{t("alsoOnGateway")}</Typography>
            </Container>

            <Container
                sx={{
                    py: 3,
                    display: "grid",
                    gap: 3,
                    gridTemplateColumns: { xs: "1fr", md: "300px 1fr" },
                }}>
                <Box component="aside" sx={{ p: 2, bgcolor: "white" }}>
                    <Box
                        sx={{
                            p: 0,
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "baseline",
                        }}>
                        <Typography variant="h3">{t("filters")}</Typography>
                        <Button variant="text" onClick={onClearAll}>
                            {t("clearAll")}
                        </Button>
                    </Box>
                    {ABPI_FILTERS.map(key => {
                        const buckets = aggregations[key]?.buckets ?? [];
                        const selected = params.filters[key] ?? [];
                        const values = Array.from(
                            new Set([
                                ...buckets.map(bucket => bucket.key),
                                ...selected,
                            ])
                        );
                        if (!values.length) {
                            return null;
                        }

                        return (
                            <Box
                                key={key}
                                component="fieldset"
                                sx={{ p: 0, mt: 2, border: 0 }}>
                                <Typography
                                    component="legend"
                                    sx={{ fontWeight: 600 }}>
                                    {t(`filterLabels.${key}`)}
                                </Typography>
                                <FormGroup>
                                    {values.map(value => {
                                        const count =
                                            buckets.find(b => b.key === value)
                                                ?.doc_count ?? 0;
                                        return (
                                            <FormControlLabel
                                                key={value}
                                                label={`${value} (${count})`}
                                                control={
                                                    <Checkbox
                                                        checked={selected.includes(
                                                            value
                                                        )}
                                                        onChange={() =>
                                                            onToggle(key, value)
                                                        }
                                                    />
                                                }
                                            />
                                        );
                                    })}
                                </FormGroup>
                            </Box>
                        );
                    })}
                </Box>

                <Box sx={{ p: 0 }} aria-busy={isLoading}>
                    <Box
                        sx={{
                            p: 0,
                            mb: 2,
                            display: "flex",
                            gap: 2,
                            flexWrap: "wrap",
                            alignItems: "center",
                            justifyContent: "space-between",
                        }}>
                        <Typography sx={{ fontWeight: 600 }}>
                            {t("results", { count: total })}
                        </Typography>
                        <Box
                            sx={{
                                p: 0,
                                display: "flex",
                                gap: 2,
                                // Bottom-aligned: the Sort label sits above
                                // its box, so centring lifts the button.
                                alignItems: "flex-end",
                            }}>
                            <TextField
                                select
                                size="small"
                                label={t("sort")}
                                value={params.sort}
                                onChange={event =>
                                    setParam("sort", event.target.value)
                                }>
                                {sortByOptionsDataset.map(option => (
                                    <MenuItem
                                        key={option.value}
                                        value={option.value}>
                                        {option.label}
                                    </MenuItem>
                                ))}
                            </TextField>
                            {/* As the main search's download button. */}
                            <Button
                                purpose="tertiary"
                                startIcon={<DownloadIcon />}
                                onClick={onDownload}
                                disabled={isDownloading || !total}
                                sx={{ whiteSpace: "nowrap", flexShrink: 0 }}>
                                {t("download")}
                            </Button>
                        </Box>
                    </Box>

                    {!isLoading && !hits.length && (
                        <Typography>{t("noResults")}</Typography>
                    )}

                    <List sx={{ p: 0, bgcolor: "white" }}>
                        {/* An entry describes a cohort or biobank, not a
                            dataset that can be requested: the survey's size
                            and samples, no request actions or quick view.
                            The team that hosts the entries isn't shown; the
                            Gateway dataset an entry is also on is, beside
                            its title. */}
                        {hits.map(hit => {
                            const facts = abpiCardFacts(hit);

                            return (
                                <ResultCard
                                    key={hit._id}
                                    result={hit}
                                    isCohortDiscoveryDisabled
                                    hideActions
                                    hideQuickView
                                    hideCustodian
                                    titleAside={
                                        <AbpiAlsoOnGateway
                                            links={facts?.alsoOnGateway ?? []}
                                        />
                                    }
                                    details={<AbpiCardDetails abpi={facts} />}
                                />
                            );
                        })}
                    </List>

                    {total > ABPI_PER_PAGE && (
                        <Box sx={{ p: 0, mt: 2 }}>
                            <Pagination
                                page={params.page}
                                count={Math.ceil(total / ABPI_PER_PAGE)}
                                onChange={(_event, page) =>
                                    setParam("page", `${page}`)
                                }
                            />
                        </Box>
                    )}
                </Box>
            </Container>
        </Box>
    );
};

export default AbpiBiobanks;
