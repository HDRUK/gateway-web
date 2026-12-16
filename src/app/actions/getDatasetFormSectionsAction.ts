"use server";

import { JSONSchemaDocument } from "@hdruk/gwdm-view";
import { PARTNER_SCHEMAS, SCHEMA_NAME } from "@/consts/schema";
import { getSchemaFromTraser, listSchemasFromTraser } from "@/utils/api";
import { capitalise, splitCamelcase } from "@/utils/general";
import { getSessionCookie } from "@/utils/getSessionCookie";
import { logger } from "@/utils/logger";
import { formSectionNames } from "@/templates/metadata/form/registry";

const NOT_IN_FORM = ["CROCOD"];

const latest = (versions: string[]) =>
    [...versions].sort((a, b) =>
        b.localeCompare(a, undefined, { numeric: true })
    )[0];

export const getDatasetFormSectionsAction = async (): Promise<
    { value: string; label: string }[]
> => {
    try {
        const available = await listSchemasFromTraser();
        const models = [SCHEMA_NAME, ...PARTNER_SCHEMAS].filter(
            model => !NOT_IN_FORM.includes(model) && available[model]?.length
        );

        const perModel = await Promise.all(
            models.map(async model => {
                const version = latest(available[model]);
                const { schema } = await getSchemaFromTraser(model, version);
                return {
                    model,
                    names: formSectionNames(
                        schema as unknown as JSONSchemaDocument,
                        { partner: model, gwdmVersion: version }
                    ),
                };
            })
        );

        const sections = new Map<string, string[]>();
        perModel.forEach(({ model, names }) => {
            names.forEach(name => {
                sections.set(name, [...(sections.get(name) ?? []), model]);
            });
        });

        return [...sections].map(([name, sectionModels]) => {
            const label = capitalise(splitCamelcase(name));
            return {
                value: name,
                label:
                    sectionModels.length < models.length
                        ? `${label} (${sectionModels.join(", ")})`
                        : label,
            };
        });
    } catch (error) {
        logger.error(
            error as object,
            await getSessionCookie(),
            "getDatasetFormSectionsAction"
        );
        return [];
    }
};
