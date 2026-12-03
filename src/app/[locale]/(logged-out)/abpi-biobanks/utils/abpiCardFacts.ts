import { SearchResultDataset } from "@/interfaces/Search";
import { ABPI_PARTNER_CONTEXT } from "./abpiSearch";

/** What the API's ABPI extension puts on a result card. */
export interface AbpiCardFacts {
    size?: string | null;
    sampleTypes?: string | null;
    /** Active Gateway datasets the entry is also on, by dataset id. */
    alsoOnGateway?: { id: number; title: string | null }[];
}

/**
 * A hit's ABPI card facts, or null when it has none - including a hit whose
 * facts come from another partner.
 */
export const abpiCardFacts = (
    hit: SearchResultDataset
): AbpiCardFacts | null => {
    const partner = hit.metadata?.additional?.partner;

    return partner?.context === ABPI_PARTNER_CONTEXT
        ? (partner.facts as AbpiCardFacts)
        : null;
};
