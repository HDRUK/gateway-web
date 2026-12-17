import { ComponentType, Fragment, ReactNode } from "react";
import {
    FieldRow,
    JSONSchemaDocument,
    JSONSchemaNode,
    labelFor,
    makeBaseComponents as makePackageComponents,
    MetadataViewComponents,
    RendererProps,
    resolveSchemaNode,
    sectionAnchorId,
} from "@hdruk/gwdm-view";
import {
    CheckCircleOutline,
    HelpOutline,
    HighlightOff,
    PlaceOutlined,
} from "@mui/icons-material";
import { Chip } from "@mui/material";
import { get } from "lodash";
import Box from "@/components/Box";
import Link from "@/components/Link";
import Typography from "@/components/Typography";
import {
    BaseVocabulary,
    GatewayMarkdown,
    makeBaseComponents,
    MetadataViewContext,
} from "../../../baseComponents";
import { makeGatewayComponents } from "../../../gateway/gatewayComponents";
import { GATEWAY_SECTIONS } from "../../../gateway/gatewaySections";

/**
 * What the API's ABPI extension adds for the dataset page (its
 * `partner_extras`): the entry's answers in the directory's filter
 * categories.
 */
export interface AbpiPageExtras {
    categories?: {
        therapeuticArea: string[] | null;
        sampleType: string[] | null;
        dataHeld: string[] | null;
        nation: string[] | null;
    } | null;
}

export interface AbpiAnswer {
    /** Short label shown above the badge. */
    label: string;
    /** Dotted path of the Yes/No/Uncertain answer, from the top of the record. */
    path: string;
}

export interface AbpiFactsProps {
    /** Credit shown top right, e.g. "Source: ABPI cohorts and biobanks directory 2026". */
    source?: string;
    /** The Yes/No/Uncertain answers, in the order shown. */
    answers: AbpiAnswer[];
}

export type AbpiVocabulary = BaseVocabulary & {
    /** The survey's key facts as one panel; parts with no data drop out. */
    AbpiFacts: ComponentType<AbpiFactsProps>;
};

/** "[Inferred: ...]" marks a value the surveyors inferred rather than found stated. */
const INFERRED_TAG = /\s*\[Inferred:\s*([^\]]*)\]/g;

const inferredLabels = (text: string) =>
    Array.from(text.matchAll(new RegExp(INFERRED_TAG))).map(match =>
        match[1].trim()
    );

/**
 * Shows a free-text answer with its "[Inferred: ...]" tags lifted out as
 * labels, so readers see which parts were inferred without raw brackets.
 */
const withInferredLabels = (Text: ComponentType<RendererProps>) => {
    const InferredText = (props: RendererProps) => {
        const { value } = props;
        if (typeof value !== "string") return <Text {...props} />;

        const labels = inferredLabels(value);
        if (!labels.length) return <Text {...props} />;

        const rest = value.replace(new RegExp(INFERRED_TAG), "").trim();

        return (
            <>
                {rest && <Text {...props} value={rest} />}
                {labels.map(label => (
                    <Chip
                        key={label}
                        size="small"
                        variant="outlined"
                        label={`Inferred: ${label}`}
                        sx={{ ml: rest ? 1 : 0, mt: 0.5 }}
                    />
                ))}
            </>
        );
    };

    return InferredText;
};

/** The schema node at a dotted path, whether or not the record has a value there. */
const schemaAt = (root: JSONSchemaDocument, path: string) => {
    let node: JSONSchemaNode | undefined = root as JSONSchemaNode;
    let key = "";

    for (key of path.split(".")) {
        node = node
            ? resolveSchemaNode(node, root).node.properties?.[key]
            : undefined;
    }

    return node ? { resolved: resolveSchemaNode(node, root), key } : undefined;
};

const labelAt = (root: JSONSchemaDocument, path: string) => {
    const found = schemaAt(root, path);
    const key = path.split(".").pop() as string;

    return found ? labelFor(found.resolved, found.key) : key;
};

const sentenceCase = (text: string) =>
    text.charAt(0).toUpperCase() + text.slice(1);

interface MissingValue {
    field: string;
    reason: string;
}

/** Each field the survey left out, under its schema label, with the reason. */
const MissingValues = ({
    value,
    schema,
}: {
    value: unknown;
    schema: JSONSchemaDocument;
}) => (
    <Box sx={{ p: 0 }}>
        {(Array.isArray(value) ? (value as MissingValue[]) : []).map(
            ({ field, reason }) => (
                <FieldRow key={field} label={labelAt(schema, field)}>
                    <Typography>{sentenceCase(reason)}</Typography>
                </FieldRow>
            )
        )}
    </Box>
);

const QUALIFIED_ANSWER_DEF = "QualifiedAnswer";

const isQualifiedAnswer = (value: unknown): value is QualifiedAnswer =>
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length > 0 &&
    Object.keys(value).every(key => key === "answer" || key === "detail");

interface QualifiedAnswer {
    answer?: string | null;
    detail?: string | null;
}

/**
 * Each Yes/No/Uncertain answer as one value - its detail, which restates the
 * answer, or the bare answer - so it renders as one row under its question's
 * label rather than as separate "Answer" and "Detail" rows.
 */
const answersAsText = (value: unknown): unknown => {
    if (isQualifiedAnswer(value)) return value.detail || value.answer || null;
    if (Array.isArray(value)) return value.map(answersAsText);
    if (value && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value).map(([key, child]) => [
                key,
                answersAsText(child),
            ])
        );
    }
    return value;
};

/** The same view, with answers read as text and typed to match. */
const withAnswersAsText = (ctx: MetadataViewContext): MetadataViewContext => ({
    ...ctx,
    data: answersAsText(ctx.data) as MetadataViewContext["data"],
    schema: {
        ...ctx.schema,
        $defs: {
            ...(ctx.schema.$defs ?? {}),
            [QUALIFIED_ANSWER_DEF]: {
                type: "string",
                title: QUALIFIED_ANSWER_DEF,
            },
        },
    } as JSONSchemaDocument,
});

interface Link {
    title?: string | null;
    url?: string | null;
}

/** Links as a list of links, titled where the survey gave a title. */
const LinkList = ({ value }: Pick<RendererProps, "value">) => (
    <Box component="ul" sx={{ m: 0, pl: 2 }}>
        {(Array.isArray(value) ? (value as Link[]) : [])
            .filter(link => link?.url)
            .map(link => (
                <li key={link.url as string}>
                    <Link
                        href={link.url as string}
                        target="_blank"
                        rel="noopener noreferrer">
                        {link.title || link.url}
                    </Link>
                </li>
            ))}
    </Box>
);

const SIZE_PATH = "abpi.identification.size";
const LOCATION_PATH = "abpi.identification.geographicLocation";
const FOLLOW_UP_PATH = "abpi.identification.followUp.answer";
const THERAPEUTIC_AREA_PATH = "abpi.diseaseAreaSamplesAndData.therapeuticArea";
const SAMPLE_TYPES_PATH = "abpi.diseaseAreaSamplesAndData.sampleTypes";
const LANDING_PAGE = "/abpi-biobanks";
const OTHER = "Other";

/**
 * A count at the start of a size answer: "~12,000", "over 2 million",
 * "c. 500". A year range ("2015-2030") is not a count.
 */
const LEADING_COUNT =
    /^((?:~|≈|>|<|c\.\s?|circa\s|approx(?:\.|imately)?\s|around\s|over\s|more than\s|up to\s)?\d[\d,]*(?:\.\d+)?(?:\s?(?:k|m|million|thousand)\b)?\+?)(?![\d–-])\s*(.*)$/i;

export interface SizeTile {
    /** The count, as written; absent when the part has none. */
    number?: string;
    /** The rest of the part, or all of it when there is no count. */
    caption?: string;
    inferred: string[];
}

/** The text split at ";" and line breaks, except inside brackets. */
const splitParts = (text: string): string[] => {
    const parts: string[] = [];
    let depth = 0;
    let part = "";

    Array.from(text).forEach(char => {
        if (char === "(" || char === "[") depth += 1;
        if ((char === ")" || char === "]") && depth > 0) depth -= 1;
        if (depth === 0 && (char === ";" || char === "\n")) {
            parts.push(part);
            part = "";
        } else {
            part += char;
        }
    });

    return [...parts, part];
};

/**
 * The size answer as tiles, each led by a count: a new tile starts at each
 * part (split at ";" or a line break, outside brackets) that starts with a
 * count. A part without one qualifies the count before it, as the survey
 * also uses ";" as ordinary punctuation, so it joins that tile's caption.
 * Only text before the first count gets a tile of its own. Null when no
 * part starts with a count, so the answer is shown as text.
 */
export const sizeTiles = (text: string): SizeTile[] | null => {
    const tiles: SizeTile[] = [];

    splitParts(text).forEach(part => {
        const inferred = inferredLabels(part);
        const clean = part.replace(new RegExp(INFERRED_TAG), "").trim();
        if (!clean && !inferred.length) return;

        const match = clean.match(LEADING_COUNT);
        const previous = tiles[tiles.length - 1];

        if (!match && previous) {
            previous.caption = [previous.caption, clean]
                .filter(Boolean)
                .join("; ");
            previous.inferred.push(...inferred);
            return;
        }

        if (!match) {
            tiles.push({ caption: clean || undefined, inferred });
            return;
        }

        const caption = match[2].replace(/^[\s:,–-]+/, "").trim();
        tiles.push({
            number: match[1].trim(),
            caption: caption || undefined,
            inferred,
        });
    });

    return tiles.some(tile => tile.number) ? tiles : null;
};

const InferredChips = ({ labels }: { labels: string[] }) => (
    <>
        {labels.map(label => (
            <Chip
                key={label}
                size="small"
                variant="outlined"
                label={`Inferred: ${label}`}
                sx={{ mt: 0.5, mr: 0.5 }}
            />
        ))}
    </>
);

const pillSx = {
    display: "inline-flex",
    alignItems: "center",
    gap: 0.5,
    px: 1.5,
    py: 0.5,
    border: 1,
    borderColor: "grey.400",
    borderRadius: 4,
    bgcolor: "white",
    color: "text.primary",
    fontSize: "0.875rem",
    lineHeight: 1.4,
} as const;

const Pill = ({ children }: { children: ReactNode }) => (
    <Box component="span" sx={pillSx}>
        {children}
    </Box>
);

/** A filter category, linking to the ABPI BioBanks page filtered by it. */
const CategoryLink = ({ filter, value }: { filter: string; value: string }) => (
    <Link
        href={`${LANDING_PAGE}?${filter}=${encodeURIComponent(value)}`}
        underline="none"
        sx={{
            ...pillSx,
            "&:hover": { borderColor: "primary.main", color: "primary.main" },
        }}>
        {value}
    </Link>
);

/** The icon that tells Yes, No and Uncertain apart; the pill itself is plain. */
const ANSWER_ICONS: Record<string, typeof CheckCircleOutline> = {
    yes: CheckCircleOutline,
    no: HighlightOff,
    uncertain: HelpOutline,
};

const NOT_PROVIDED = "Not provided";

/** Yes / No / Uncertain as a white pill with an icon; anything else as plain text. */
const AnswerBadge = ({ value }: { value?: string }) => {
    if (!value?.trim()) {
        return (
            <Box
                component="span"
                data-answer="not-provided"
                sx={{
                    ...pillSx,
                    borderStyle: "dashed",
                    bgcolor: "transparent",
                    color: "text.secondary",
                }}>
                {NOT_PROVIDED}
            </Box>
        );
    }
    const answer = value.trim().toLowerCase();
    const Icon = ANSWER_ICONS[answer];
    if (!Icon) return <Box sx={{ p: 0 }}>{value}</Box>;

    return (
        <Box component="span" data-answer={answer} sx={pillSx}>
            <Icon
                sx={{ fontSize: "1rem", color: "text.secondary" }}
                aria-hidden
            />
            {value}
        </Box>
    );
};

const Caption = ({ children }: { children: ReactNode }) => (
    <Typography
        variant="caption"
        component="div"
        sx={{ color: "text.secondary" }}>
        {children}
    </Typography>
);

const textAt = (data: unknown, path: string): string | undefined => {
    const value: unknown = get(data, path);
    return typeof value === "string" && value.trim() ? value.trim() : undefined;
};

export const LINKS_PATH = "abpi.links";

export const makeComponents = (ctx: MetadataViewContext): AbpiVocabulary => {
    const gateway = makeGatewayComponents({
        duoCodeDetails: ctx.duoCodeDetails,
    });
    const components: MetadataViewComponents = {
        ...gateway,
        text: withInferredLabels(gateway.text as ComponentType<RendererProps>),
        objectTable: props => {
            const Table = gateway.objectTable as ComponentType<RendererProps>;
            return props.path === LINKS_PATH ? (
                <LinkList {...props} />
            ) : (
                <Table {...props} />
            );
        },
    };
    const Text = components.text as ComponentType<RendererProps>;

    const AbpiFacts = ({ source, answers }: AbpiFactsProps) => {
        const categories =
            (ctx.partnerExtras as AbpiPageExtras | null | undefined)
                ?.categories ?? null;
        const size = textAt(ctx.data, SIZE_PATH);
        const tiles = size ? sizeTiles(size) : null;
        const location = textAt(ctx.data, LOCATION_PATH)
            ?.split(";")[0]
            .replace(new RegExp(INFERRED_TAG), "")
            .trim();
        const nations = categories?.nation ?? [];
        const place = [...nations, location].filter(Boolean).join(" · ");
        const isLongitudinal =
            textAt(ctx.data, FOLLOW_UP_PATH)?.toLowerCase() === "yes";
        const links: unknown = get(ctx.data, LINKS_PATH);
        const hasLinks =
            Array.isArray(links) && links.some(link => (link as Link)?.url);

        const categoryRows = [
            {
                label: "Therapeutic area",
                filter: "abpiTherapeuticArea",
                values: categories?.therapeuticArea,
                text: textAt(ctx.data, THERAPEUTIC_AREA_PATH),
            },
            {
                label: "Sample types",
                filter: "abpiSampleType",
                values: categories?.sampleType,
                text: textAt(ctx.data, SAMPLE_TYPES_PATH),
            },
        ]
            .map(row => ({
                ...row,
                values: (row.values ?? []).filter(value => value !== OTHER),
            }))
            .filter(row => row.values.length || row.text);

        return (
            <Box
                component="section"
                aria-label="Key facts"
                sx={{
                    p: { xs: 2, md: 2.5 },
                    mb: 3,
                    border: 1,
                    borderColor: "grey.300",
                    borderRadius: 2,
                    bgcolor: "grey.50",
                    display: "flex",
                    flexDirection: "column",
                    gap: 2.5,
                }}>
                {(isLongitudinal || place || source) && (
                    <Box
                        sx={{
                            p: 0,
                            display: "flex",
                            flexWrap: "wrap",
                            gap: 1,
                            alignItems: "center",
                        }}>
                        {isLongitudinal && <Pill>Longitudinal</Pill>}
                        {place && (
                            <Pill>
                                <PlaceOutlined
                                    sx={{
                                        fontSize: "1rem",
                                        color: "primary.main",
                                    }}
                                    aria-hidden
                                />
                                {place}
                            </Pill>
                        )}
                        {source && (
                            <Typography
                                variant="body2"
                                sx={{ ml: "auto", color: "text.secondary" }}>
                                {source}
                            </Typography>
                        )}
                    </Box>
                )}

                {/* At the top, for easy access to the resource itself. */}
                {hasLinks && (
                    <Box sx={{ p: 0 }}>
                        <Caption>{labelAt(ctx.schema, LINKS_PATH)}</Caption>
                        <LinkList value={links} />
                    </Box>
                )}

                {size && (
                    <Box sx={{ p: 0 }}>
                        <Caption>{labelAt(ctx.schema, SIZE_PATH)}</Caption>
                        {tiles ? (
                            <Box
                                sx={{
                                    p: 0,
                                    mt: 0.75,
                                    display: "grid",
                                    gap: 1.5,
                                    gridTemplateColumns:
                                        "repeat(auto-fit, minmax(180px, 1fr))",
                                }}>
                                {tiles.map((tile, index) => (
                                    <Box
                                        key={index}
                                        data-size-tile
                                        sx={{
                                            p: 1.5,
                                            border: 1,
                                            borderColor: "grey.300",
                                            borderRadius: 1.5,
                                            bgcolor: "white",
                                        }}>
                                        {tile.number && (
                                            <Box
                                                data-size-number
                                                sx={{
                                                    p: 0,
                                                    fontSize: "1.75rem",
                                                    fontWeight: 700,
                                                    lineHeight: 1.2,
                                                }}>
                                                {tile.number}
                                            </Box>
                                        )}
                                        {tile.caption && (
                                            <Box
                                                data-size-caption
                                                sx={{
                                                    p: 0,
                                                    fontSize: tile.number
                                                        ? "0.875rem"
                                                        : "1rem",
                                                    color: tile.number
                                                        ? "text.secondary"
                                                        : "text.primary",
                                                }}>
                                                {tile.caption}
                                            </Box>
                                        )}
                                        <InferredChips labels={tile.inferred} />
                                    </Box>
                                ))}
                            </Box>
                        ) : (
                            <Text
                                {...({
                                    value: size,
                                    path: SIZE_PATH,
                                } as RendererProps)}
                            />
                        )}
                    </Box>
                )}

                {!!categoryRows.length && (
                    <Box
                        sx={{
                            p: 0,
                            display: "grid",
                            gridTemplateColumns: { xs: "1fr", sm: "150px 1fr" },
                            columnGap: 2,
                            rowGap: 1,
                            alignItems: "center",
                        }}>
                        {categoryRows.map(row => (
                            <Fragment key={row.filter}>
                                <Typography
                                    variant="body2"
                                    sx={{ color: "text.secondary" }}>
                                    {row.label}
                                </Typography>
                                <Box
                                    sx={{
                                        p: 0,
                                        display: "flex",
                                        flexWrap: "wrap",
                                        gap: 1,
                                    }}>
                                    {row.values.length
                                        ? row.values.map(value => (
                                              <CategoryLink
                                                  key={value}
                                                  filter={row.filter}
                                                  value={value}
                                              />
                                          ))
                                        : row.text}
                                </Box>
                            </Fragment>
                        ))}
                    </Box>
                )}

                {!!answers.length && (
                    <Box
                        sx={{
                            p: 0,
                            pt: 2,
                            borderTop: 1,
                            borderColor: "grey.300",
                            display: "grid",
                            gap: 2,
                            gridTemplateColumns:
                                "repeat(auto-fit, minmax(150px, 1fr))",
                        }}>
                        {answers.map(answer => (
                            <Box key={answer.path} data-fact sx={{ p: 0 }}>
                                <Box
                                    data-fact-label
                                    sx={{
                                        p: 0,
                                        mb: 0.5,
                                        fontSize: "0.875rem",
                                        color: "text.secondary",
                                    }}>
                                    {answer.label}
                                </Box>
                                <AnswerBadge
                                    value={textAt(ctx.data, answer.path)}
                                />
                            </Box>
                        ))}
                    </Box>
                )}

                <Box sx={{ p: 0 }}>
                    <Link href={`#${sectionAnchorId("abpi")}`}>
                        Show full survey wording
                    </Link>
                </Box>
            </Box>
        );
    };

    return {
        ...makeBaseComponents(ctx),
        ...makePackageComponents(withAnswersAsText(ctx), {
            components,
            specialSections: {
                ...GATEWAY_SECTIONS,
                missingValues: value => (
                    <MissingValues value={value} schema={ctx.schema} />
                ),
            },
            Markdown: GatewayMarkdown,
        }),
        AbpiFacts,
    };
};
