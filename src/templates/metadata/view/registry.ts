import type { TemplateMeta } from "@hdruk/gwdm-view";
import { createTemplateRegistry } from "@hdruk/gwdm-view";
import { generatedTemplates } from "./registry.generated";

export type { GeneratedTemplate, TemplateMeta } from "@hdruk/gwdm-view";
export { DEFAULT_PARTNER } from "@hdruk/gwdm-view";

/**
 * The Gateway's own additions to a template's `meta`. The registry passes
 * each template's exported `meta` through whole, so these sit beside the
 * package's keys without changing @hdruk/gwdm-view.
 */
export interface GatewayTemplateMeta extends TemplateMeta {
    /**
     * Leaves the data custodian (the owning team) out of the page frame:
     * the title link and the sources panel. For records a team hosts but
     * doesn't own.
     */
    hideCustodian?: boolean;
    /**
     * The template's records have nothing to request: the page frame drops
     * the access request and enquiry buttons, the stats tiles and the mind
     * map, but keeps "Add to library". Set by templates whose partner only
     * publishes such records (ABPI), so the page doesn't depend on each
     * record carrying `required.recordType`.
     */
    libraryOnly?: boolean;
    /**
     * Section headings to use instead of the schema's `title`, by top-level
     * section name. Applies to the section's heading and its nav entry, so
     * the page can drop wording the schema keeps for its own docs (ABPI's
     * "Cohort or biobank (ABPI)") without a schema release.
     */
    sectionTitles?: Record<string, string>;
}

/**
 * The schema with each named top-level section's `title` replaced, for a
 * template's `meta.sectionTitles`. Returns the schema itself when there is
 * nothing to replace; never mutates it.
 */
export const withSectionTitles = <T extends { properties?: unknown }>(
    schema: T,
    titles?: Record<string, string>
): T => {
    const properties = schema.properties as
        | Record<string, Record<string, unknown>>
        | undefined;
    const names = Object.keys(titles ?? {}).filter(name => properties?.[name]);

    if (!titles || !properties || !names.length) return schema;

    return {
        ...schema,
        properties: {
            ...properties,
            ...Object.fromEntries(
                names.map(name => [
                    name,
                    { ...properties[name], title: titles[name] },
                ])
            ),
        },
    };
};

// Partners without a template of their own fall back to HDRUK's.
export const { getMetadataTemplate, listMetadataTemplates } =
    createTemplateRegistry(generatedTemplates);
