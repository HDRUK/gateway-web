import { JSONSchemaDocument, createTemplateRegistry } from "@hdruk/gwdm-view";
import { rootSections } from "@hdruk/metadata-onboard";
import type { FormTemplateMeta } from "@hdruk/metadata-onboard";
import { generatedTemplates } from "./registry.generated";

export const FALLBACK_TEMPLATE = "GENERIC";

export const { getMetadataTemplate: getFormTemplate } = createTemplateRegistry(
    generatedTemplates,
    {
        fallbackPartner: FALLBACK_TEMPLATE,
    }
);

const DEFAULT_META: Partial<FormTemplateMeta> = {
    system: ["identifier", "version", "revisions", "issued", "modified"],
    clearOnDuplicate: ["summary.title"],
};

export const formTemplateMeta = (meta: unknown): FormTemplateMeta => ({
    ...DEFAULT_META,
    ...(meta as FormTemplateMeta),
});

export const formSectionNames = (
    schema: JSONSchemaDocument,
    template: { partner: string; gwdmVersion: string }
): string[] => {
    const { sections, system = [] } = formTemplateMeta(
        getFormTemplate(template).meta
    );
    return (
        sections ?? rootSections(schema).filter(name => !system.includes(name))
    );
};
