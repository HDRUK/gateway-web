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
}

// Partners without a template of their own fall back to HDRUK's.
export const { getMetadataTemplate, listMetadataTemplates } =
    createTemplateRegistry(generatedTemplates);
