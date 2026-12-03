import { SearchCategory } from "@/interfaces/Search";
import { HDRUK_SOURCE_VALUE } from "@/consts/search";

/**
 * The ABPI BioBanks page is a dataset search scoped to the ABPI partner
 * context. The scope is added last, so nothing in the URL can widen it.
 */
export const ABPI_PARTNER_CONTEXT = "ABPI";

/**
 * The filters the ABPI contract asks for, in its order. Therapeutic area,
 * sample type and data held are the API's categories for ABPI's free text
 * (config/abpi_facets.php); the last two are Yes/No/Uncertain answers.
 */
export const ABPI_FILTERS = [
    "abpiTherapeuticArea",
    "abpiSampleType",
    "abpiDataHeld",
    "abpiDataLinkage",
    "abpiIndustryAccess",
] as const;

export type AbpiFilter = (typeof ABPI_FILTERS)[number];

export const ABPI_PER_PAGE = 25;
export const DEFAULT_SORT = "score:desc";

export interface AbpiSearchParams {
    query: string;
    page: number;
    sort: string;
    filters: Partial<Record<AbpiFilter, string[]>>;
}

export const parseAbpiParams = (params: URLSearchParams): AbpiSearchParams => {
    const page = parseInt(params.get("page") ?? "1", 10);
    const filters: AbpiSearchParams["filters"] = {};

    ABPI_FILTERS.forEach(key => {
        const values = (params.get(key) ?? "").split("|").filter(Boolean);
        if (values.length) {
            filters[key] = values;
        }
    });

    return {
        query: params.get("query") ?? "",
        page: Number.isNaN(page) || page < 1 ? 1 : page,
        sort: params.get("sort") || DEFAULT_SORT,
        filters,
    };
};

const scopedFilters = (filters: AbpiSearchParams["filters"]) => ({
    dataset: {
        ...filters,
        partnerContext: [ABPI_PARTNER_CONTEXT],
    },
});

export const getAbpiSearchBody = ({
    query,
    page,
    sort,
    filters,
}: AbpiSearchParams) => ({
    query: query || undefined,
    type: SearchCategory.DATASETS,
    sort,
    per_page: ABPI_PER_PAGE,
    page,
    dataSource: HDRUK_SOURCE_VALUE,
    view_type: "mini",
    filters: scopedFilters(filters),
});

export const getAbpiExportBody = ({ query, filters }: AbpiSearchParams) => ({
    query: query || undefined,
    download_type: "list",
    filters: scopedFilters(filters),
});

/** Adds or removes one filter value, returning to the first page of results. */
export const withFilterToggled = (
    params: URLSearchParams,
    key: AbpiFilter,
    value: string
): URLSearchParams => {
    const next = new URLSearchParams(params);
    const values = (next.get(key) ?? "").split("|").filter(Boolean);
    const updated = values.includes(value)
        ? values.filter(v => v !== value)
        : [...values, value];

    if (updated.length) {
        next.set(key, updated.join("|"));
    } else {
        next.delete(key);
    }
    next.delete("page");

    return next;
};
