import { getSchemaFromTraser, listSchemasFromTraser } from "@/utils/api";
import traserSchema from "@/mocks/data/dataset/onboarding/traserSchema";
import { getDatasetFormSectionsAction } from "./getDatasetFormSectionsAction";

jest.mock("@/utils/api", () => ({
    getSchemaFromTraser: jest.fn(),
    listSchemasFromTraser: jest.fn(),
}));
jest.mock("@/utils/getSessionCookie", () => ({
    getSessionCookie: jest.fn().mockResolvedValue("session"),
}));

const hdruk = traserSchema("HDRUK", "4.1.0");
const pruk = traserSchema("PRUK", "1.0.0");

describe("getDatasetFormSectionsAction", () => {
    if (!hdruk || !pruk) {
        it.skip("merges the known schemas' sections (needs Traser)", () => {});
        return;
    }

    it("merges the latest version of each known form schema's sections", async () => {
        (listSchemasFromTraser as jest.Mock).mockResolvedValue({
            HDRUK: ["2.0.2", "4.1.0", "3.0.0"],
            PRUK: ["1.0.0"],
            CROCOD: ["1.0.0"],
            GWDM: ["2.3"],
        });
        (getSchemaFromTraser as jest.Mock).mockImplementation(
            async (name: string) => ({
                schema: name === "HDRUK" ? hdruk : pruk,
            })
        );

        const sections = await getDatasetFormSectionsAction();

        expect(
            (getSchemaFromTraser as jest.Mock).mock.calls.map(
                ([name, version]) => `${name} ${version}`
            )
        ).toEqual(["HDRUK 4.1.0", "PRUK 1.0.0"]);
        expect(sections).toEqual(
            expect.arrayContaining([
                { value: "summary", label: "Summary" },
                {
                    value: "enrichmentAndLinkage",
                    label: "Enrichment and linkage (HDRUK)",
                },
                { value: "linkage", label: "Linkage (PRUK)" },
            ])
        );
        expect(sections.map(({ value }) => value)).not.toContain("revisions");
    });
});
